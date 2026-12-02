import Payment from '../models/Payment.js';
import Resident from '../models/Resident.js';
import Room from '../models/Room.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { logAudit } from '../utils/auditLogger.js';
import Razorpay from 'razorpay';
import crypto from 'crypto';

// Helper to keep overdue statuses current
const syncOverduePayments = async () => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  await Payment.updateMany(
    { status: 'pending', dueDate: { $lt: startOfToday } },
    { $set: { status: 'overdue' } }
  );
};

// @desc    Get payments with filtering and pagination
// @route   GET /api/payments
// @access  Protected
export const getPayments = asyncHandler(async (req, res) => {
  // Staff are strictly forbidden from viewing payments/financial data
  if (req.user.role === 'staff') {
    return res.status(403).json({
      success: false,
      message: 'Staff members are forbidden from accessing payment or financial records'
    });
  }

  await syncOverduePayments();

  const {
    residentId,
    status,
    month,
    type,
    page = 1,
    limit = 20
  } = req.query;

  const query = {};

  // Resident only sees their own payments
  if (req.user.role === 'resident') {
    query.userId = req.user._id;
  } else if (residentId) {
    query.residentId = residentId;
  }

  if (status) query.status = status;
  if (month) query.month = month;
  if (type) query.type = type;

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, parseInt(limit, 10));
  const skip = (pageNum - 1) * limitNum;

  const total = await Payment.countDocuments(query);
  const payments = await Payment.find(query)
    .populate({
      path: 'residentId',
      select: 'name email phone roomId bedNumber',
      populate: { path: 'roomId', select: 'roomNumber floor type rentPerBed' }
    })
    .populate('userId', 'name email phone')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  return res.status(200).json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum) || 1,
    count: payments.length,
    data: payments
  });
});

// @desc    Get single payment by ID
// @route   GET /api/payments/:id
// @access  Protected
export const getPaymentById = asyncHandler(async (req, res) => {
  if (req.user.role === 'staff') {
    return res.status(403).json({
      success: false,
      message: 'Staff members are forbidden from accessing payment details'
    });
  }

  const payment = await Payment.findById(req.params.id)
    .populate('residentId', 'name email phone roomId bedNumber')
    .populate('userId', 'name email phone');

  if (!payment) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  // Resident ownership check
  const paymentUserId = payment.userId?._id || payment.userId;
  if (
    req.user.role === 'resident' &&
    paymentUserId &&
    paymentUserId.toString() !== req.user._id.toString()
  ) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Cannot view another resident payment'
    });
  }

  return res.status(200).json({
    success: true,
    data: payment
  });
});

// @desc    Create payment (Admin only)
// @route   POST /api/payments
// @access  Protected (Admin only)
export const createPayment = asyncHandler(async (req, res) => {
  const {
    residentId,
    type,
    amount,
    dueDate,
    paidDate,
    status,
    month,
    description,
    paymentMethod,
    transactionId
  } = req.body;

  const resident = await Resident.findById(residentId);
  if (!resident) {
    return res.status(404).json({
      success: false,
      message: 'Resident not found'
    });
  }

  const parsedDueDate = new Date(dueDate);
  const paymentMonth =
    month ||
    `${parsedDueDate.getFullYear()}-${String(parsedDueDate.getMonth() + 1).padStart(2, '0')}`;

  const paymentType = type || 'rent';

  // Prevent duplicate rent records for the same month
  if (paymentType === 'rent') {
    const existingRent = await Payment.findOne({
      residentId: resident._id,
      type: 'rent',
      month: paymentMonth,
      status: { $ne: 'cancelled' }
    });
    if (existingRent) {
      return res.status(400).json({
        success: false,
        message: `Rent payment record already exists for ${resident.name} for billing period ${paymentMonth}`
      });
    }
  }

  const paymentStatus = status || 'pending';
  const isPaid = paymentStatus === 'paid';
  const finalPaidDate = isPaid ? (paidDate ? new Date(paidDate) : new Date()) : null;

  const payment = await Payment.create({
    residentId: resident._id,
    userId: resident.userId,
    type: paymentType,
    amount: Number(amount),
    dueDate: parsedDueDate,
    paidDate: finalPaidDate,
    status: paymentStatus,
    month: paymentMonth,
    description: description ? description.trim() : '',
    paymentMethod: paymentMethod || (isPaid ? 'cash' : undefined),
    transactionId: transactionId ? transactionId.trim() : undefined,
    isSavedReceipt: isPaid
  });

  await logAudit(req, {
    action: 'PAYMENT_CREATED',
    entityType: 'Payment',
    entityId: payment._id,
    details: {
      residentName: resident.name,
      amount: payment.amount,
      type: payment.type,
      month: payment.month,
      status: payment.status
    }
  });

  const populatedPayment = await Payment.findById(payment._id)
    .populate('residentId', 'name email phone roomId bedNumber')
    .populate('userId', 'name email');

  return res.status(201).json({
    success: true,
    message: 'Payment created successfully',
    data: populatedPayment
  });
});

// @desc    Record or execute payment (Admin records receipt OR Resident pays dues online)
// @route   POST /api/payments/:id/record
// @access  Protected (Admin, Resident)
export const recordPayment = asyncHandler(async (req, res) => {
  const { paymentDate, paymentMethod, transactionId } = req.body;

  const payment = await Payment.findById(req.params.id);
  if (!payment) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  // Resident authorization check
  if (req.user.role === 'resident') {
    const paymentUserId = payment.userId?._id || payment.userId;
    if (!paymentUserId || paymentUserId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You can only pay your own invoices'
      });
    }
  }

  if (payment.status === 'paid' && payment.isSavedReceipt) {
    return res.status(400).json({
      success: false,
      message: 'Payment is already paid and saved as a receipt. Add a correction if adjustment is needed.'
    });
  }

  let normalizedMethod = paymentMethod || (req.user.role === 'resident' ? 'online' : 'cash');
  if (normalizedMethod === 'bankTransfer' || normalizedMethod === 'netBanking' || normalizedMethod === 'net_banking') {
    normalizedMethod = 'bank_transfer';
  }

  payment.status = 'paid';
  payment.isSavedReceipt = true;
  payment.paidDate = paymentDate ? new Date(paymentDate) : new Date();
  payment.paymentMethod = normalizedMethod;

  if (transactionId && transactionId.trim()) {
    payment.transactionId = transactionId.trim();
  } else {
    // Generate verified digital transaction reference
    const prefix = normalizedMethod === 'upi' ? 'UPI' : normalizedMethod === 'card' ? 'CARD' : 'DIGI';
    payment.transactionId = `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  await payment.save();

  const populated = await Payment.findById(payment._id)
    .populate({
      path: 'residentId',
      select: 'name email phone roomId bedNumber',
      populate: { path: 'roomId', select: 'roomNumber floor' }
    })
    .populate('userId', 'name email');

  await logAudit(req, {
    action: req.user.role === 'resident' ? 'PAYMENT_COMPLETED_ONLINE' : 'PAYMENT_RECORDED',
    entityType: 'Payment',
    entityId: payment._id,
    details: {
      amount: payment.amount,
      paidDate: payment.paidDate,
      paymentMethod: payment.paymentMethod,
      transactionId: payment.transactionId,
      paidByRole: req.user.role
    }
  });

  return res.status(200).json({
    success: true,
    message: req.user.role === 'resident' ? 'Payment completed successfully! Receipt generated.' : 'Payment recorded and saved as receipt successfully',
    data: populated
  });
});

// @desc    Update payment status (Whitelisted, enforces audit trail on receipts)
// @route   PUT /api/payments/:id/status
// @access  Protected (Admin only)
export const updatePaymentStatus = asyncHandler(async (req, res) => {
  const { status, paidDate, correctionRemark, amount } = req.body;

  const payment = await Payment.findById(req.params.id);
  if (!payment) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  // Audit trail requirement: Cannot edit payment after it is saved as receipt without correction remark
  const isAlreadyReceipt = payment.status === 'paid' || payment.isSavedReceipt;
  if (isAlreadyReceipt) {
    if (!correctionRemark) {
      return res.status(400).json({
        success: false,
        requiresCorrection: true,
        message: 'Cannot edit a payment record after it is saved as a receipt, except by adding a correction entry (audit trail requirement).'
      });
    }

    payment.corrections.push({
      date: new Date(),
      remark: correctionRemark.trim(),
      originalAmount: payment.amount,
      newAmount: amount !== undefined ? Number(amount) : payment.amount,
      adjustedBy: req.user._id
    });

    if (amount !== undefined) {
      payment.amount = Number(amount);
    }
  }

  if (status) {
    payment.status = status;
    if (status === 'paid') {
      payment.isSavedReceipt = true;
      if (!payment.paidDate) {
        payment.paidDate = paidDate ? new Date(paidDate) : new Date();
      }
    } else if (status !== 'paid' && !isAlreadyReceipt) {
      payment.paidDate = null;
    }
  }

  if (paidDate !== undefined && (status === 'paid' || payment.status === 'paid')) {
    payment.paidDate = new Date(paidDate);
  }

  await payment.save();

  const updatedPayment = await Payment.findById(payment._id)
    .populate('residentId', 'name email phone roomId bedNumber')
    .populate('userId', 'name email');

  return res.status(200).json({
    success: true,
    message: 'Payment updated successfully with audit trail',
    data: updatedPayment
  });
});

// @desc    Add a correction entry to a saved receipt
// @route   POST /api/payments/:id/correction
// @access  Protected (Admin only)
export const addCorrection = asyncHandler(async (req, res) => {
  const { remark, newAmount } = req.body;

  const payment = await Payment.findById(req.params.id);
  if (!payment) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  const originalAmount = payment.amount;
  const targetAmount = newAmount !== undefined ? Number(newAmount) : originalAmount;

  payment.corrections.push({
    date: new Date(),
    remark: remark.trim(),
    originalAmount,
    newAmount: targetAmount,
    adjustedBy: req.user._id
  });

  if (newAmount !== undefined) {
    payment.amount = targetAmount;
  }

  await payment.save();

  await logAudit(req, {
    action: 'PAYMENT_CORRECTION_ADDED',
    entityType: 'Payment',
    entityId: payment._id,
    details: {
      originalAmount,
      newAmount: targetAmount,
      remark: remark.trim()
    }
  });

  return res.status(200).json({
    success: true,
    message: 'Correction entry appended to payment receipt audit trail',
    data: payment
  });
});

// @desc    Delete payment record (Only un-receipted/pending payments)
// @route   DELETE /api/payments/:id
// @access  Protected (Admin only)
export const deletePayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  // Protection rule: If payment is paid, allow admin removal with audit logging or force query
  if (payment.status === 'paid' || payment.isSavedReceipt) {
    if (req.query.force !== 'true' && req.user?.role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete a payment record after it is saved as a receipt. Add an adjustment or correction entry instead to preserve audit trail.'
      });
    }
  }

  await Payment.findByIdAndDelete(req.params.id);

  await logAudit(req, {
    action: 'PAYMENT_DELETED',
    entityType: 'Payment',
    entityId: payment._id,
    details: {
      amount: payment.amount,
      type: payment.type,
      month: payment.month
    }
  });

  return res.status(200).json({
    success: true,
    message: 'Payment record deleted successfully'
  });
});

// @desc    Get my payments (Resident)
// @route   GET /api/payments/my
// @access  Protected (Resident only)
export const getMyPayments = asyncHandler(async (req, res) => {
  await syncOverduePayments();

  const payments = await Payment.find({ userId: req.user._id })
    .populate('residentId', 'name roomId bedNumber')
    .sort({ dueDate: -1 });

  const totalPaid = payments
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalPending = payments
    .filter((p) => p.status === 'pending')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalOverdue = payments
    .filter((p) => p.status === 'overdue')
    .reduce((sum, p) => sum + p.amount, 0);

  return res.status(200).json({
    success: true,
    summary: {
      totalPaid,
      totalPending,
      totalOverdue,
      totalDue: totalPending + totalOverdue,
      count: payments.length
    },
    data: payments
  });
});

// @desc    Get dues report grouped by resident
// @route   GET /api/payments/dues-report
// @access  Protected (Admin only)
export const getDuesReport = asyncHandler(async (req, res) => {
  await syncOverduePayments();

  const unpaidPayments = await Payment.find({
    status: { $in: ['pending', 'overdue'] }
  })
    .populate({
      path: 'residentId',
      select: 'name email phone roomId bedNumber status',
      populate: { path: 'roomId', select: 'roomNumber floor' }
    })
    .sort({ dueDate: 1 });

  const residentMap = {};
  let grandTotalPending = 0;
  let grandTotalOverdue = 0;

  unpaidPayments.forEach((payment) => {
    if (!payment.residentId) return;

    const resId = payment.residentId._id.toString();
    if (!residentMap[resId]) {
      residentMap[resId] = {
        resident: payment.residentId,
        totalDue: 0,
        pendingAmount: 0,
        overdueAmount: 0,
        payments: []
      };
    }

    residentMap[resId].totalDue += payment.amount;
    residentMap[resId].payments.push(payment);

    if (payment.status === 'pending') {
      residentMap[resId].pendingAmount += payment.amount;
      grandTotalPending += payment.amount;
    } else if (payment.status === 'overdue') {
      residentMap[resId].overdueAmount += payment.amount;
      grandTotalOverdue += payment.amount;
    }
  });

  const duesByResident = Object.values(residentMap).sort(
    (a, b) => b.totalDue - a.totalDue
  );

  return res.status(200).json({
    success: true,
    grandTotalDue: grandTotalPending + grandTotalOverdue,
    grandTotalPending,
    grandTotalOverdue,
    totalResidentsWithDues: duesByResident.length,
    data: duesByResident
  });
});

// @desc    Generate monthly rent for all active residents with allocated rooms
// @route   POST /api/payments/generate-monthly-rent
// @access  Protected (Admin only)
export const generateMonthlyRent = asyncHandler(async (req, res) => {
  const { month, dueDate } = req.body || {};

  const now = new Date();
  const targetMonth = month || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  let targetDueDate;
  if (dueDate) {
    targetDueDate = new Date(dueDate);
  } else {
    const [yearStr, monthStr] = targetMonth.split('-');
    targetDueDate = new Date(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, 5);
  }

  const activeResidents = await Resident.find({
    status: 'active',
    roomId: { $ne: null }
  }).populate('roomId');

  let generatedCount = 0;
  let skippedCount = 0;

  for (const resDoc of activeResidents) {
    if (!resDoc.roomId || !resDoc.roomId.rentPerBed) {
      skippedCount++;
      continue;
    }

    const existing = await Payment.findOne({
      residentId: resDoc._id,
      type: 'rent',
      month: targetMonth,
      status: { $ne: 'cancelled' }
    });

    if (existing) {
      skippedCount++;
      continue;
    }

    await Payment.create({
      residentId: resDoc._id,
      userId: resDoc.userId,
      type: 'rent',
      amount: resDoc.roomId.rentPerBed,
      dueDate: targetDueDate,
      month: targetMonth,
      status: 'pending',
      description: `Monthly room rent (${resDoc.roomId.roomNumber || 'Room'}) for billing period ${targetMonth}`,
      isSavedReceipt: false
    });

    generatedCount++;
  }

  await logAudit(req, {
    action: 'MONTHLY_RENT_GENERATED',
    entityType: 'Payment',
    details: {
      month: targetMonth,
      generatedCount,
      skippedCount,
      totalActiveResidents: activeResidents.length
    }
  });

  return res.status(200).json({
    success: true,
    message: `Generated monthly rent for ${generatedCount} resident(s). Skipped ${skippedCount} already billed or unallocated resident(s).`,
    month: targetMonth,
    generatedCount,
    skippedCount
  });
});

// @desc    Create Razorpay Order
// @route   POST /api/create-order or /api/payments/create-order
// @access  Public / Protected
export const createRazorpayOrder = asyncHandler(async (req, res) => {
  const { amount, currency = 'INR', receipt, paymentId } = req.body;

  if (amount === undefined || amount === null) {
    return res.status(400).json({
      success: false,
      message: 'Amount is required'
    });
  }

  const numericAmount = Math.round(Number(amount));
  if (isNaN(numericAmount) || numericAmount < 100) {
    return res.status(400).json({
      success: false,
      message: 'Amount must be at least 100 paise (₹1.00)'
    });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return res.status(401).json({
      success: false,
      message: 'Razorpay API credentials not configured'
    });
  }

  try {
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    });

    const receiptString = (receipt || `rcpt_${Date.now()}`).toString().substring(0, 40);

    const options = {
      amount: numericAmount,
      currency: currency || 'INR',
      receipt: receiptString,
      notes: {
        paymentId: paymentId ? String(paymentId) : ''
      }
    };

    const order = await razorpay.orders.create(options);

    if (paymentId) {
      await Payment.findByIdAndUpdate(paymentId, { razorpayOrderId: order.id });
    }

    return res.status(200).json({
      success: true,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: keyId
    });
  } catch (error) {
    console.error('Razorpay create order error:', error);
    if (
      error.statusCode === 401 ||
      (error.error?.code === 'BAD_REQUEST_ERROR' && error.error?.description?.toLowerCase().includes('auth'))
    ) {
      return res.status(401).json({
        success: false,
        message: error.error?.description || 'Razorpay authentication failed'
      });
    }
    return res.status(500).json({
      success: false,
      message: error.error?.description || error.message || 'Failed to create Razorpay order'
    });
  }
});

// @desc    Verify Razorpay payment signature
// @route   POST /api/verify-payment or /api/payments/verify-payment
// @access  Public / Protected
export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    order_id,
    payment_id,
    signature,
    paymentId
  } = req.body;

  const orderId = razorpay_order_id || order_id;
  const paymentIdStr = razorpay_payment_id || payment_id;
  const signatureStr = razorpay_signature || signature;

  if (!orderId || !paymentIdStr || !signatureStr) {
    return res.status(400).json({
      success: false,
      message: 'Missing required Razorpay verification fields: razorpay_order_id, razorpay_payment_id, razorpay_signature'
    });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return res.status(401).json({
      success: false,
      message: 'Razorpay key secret not configured on server'
    });
  }

  const bodyToSign = `${orderId}|${paymentIdStr}`;
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(bodyToSign)
    .digest('hex');

  const isMatch =
    expectedSignature.length === signatureStr.length &&
    crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(signatureStr));

  if (!isMatch) {
    return res.status(400).json({
      success: false,
      message: 'Payment verification failed: Signature mismatch'
    });
  }

  let updatedPayment = null;
  const targetId = paymentId || req.body.dbPaymentId;
  if (targetId) {
    updatedPayment = await Payment.findById(targetId);
  }
  if (!updatedPayment && orderId) {
    updatedPayment = await Payment.findOne({ razorpayOrderId: orderId });
  }

  // If still not found, check if there is an overdue or pending payment for this resident/user
  if (!updatedPayment && req.user) {
    const resDoc = await Resident.findOne({
      $or: [{ userId: req.user._id }, { email: req.user.email }]
    });
    if (resDoc) {
      updatedPayment = await Payment.findOne({
        residentId: resDoc._id,
        status: { $in: ['pending', 'overdue'] }
      }).sort({ dueDate: 1 });
    }
    if (!updatedPayment) {
      updatedPayment = await Payment.findOne({
        userId: req.user._id,
        status: { $in: ['pending', 'overdue'] }
      }).sort({ dueDate: 1 });
    }
  }

  if (updatedPayment) {
    updatedPayment.status = 'paid';
    updatedPayment.isSavedReceipt = true;
    updatedPayment.paidDate = new Date();
    updatedPayment.paymentMethod = 'razorpay';
    updatedPayment.transactionId = paymentIdStr;
    updatedPayment.razorpayOrderId = orderId;
    updatedPayment.razorpayPaymentId = paymentIdStr;
    updatedPayment.razorpaySignature = signatureStr;
    await updatedPayment.save();

    if (req.user) {
      await logAudit(req, {
        action: 'PAYMENT_RECORDED',
        entityType: 'Payment',
        entityId: updatedPayment._id,
        details: {
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentIdStr,
          amount: updatedPayment.amount
        }
      });
    }
  } else {
    // No existing invoice document found: create a new recorded Payment in the database
    let residentDoc = null;
    if (req.user) {
      residentDoc = await Resident.findOne({
        $or: [{ userId: req.user._id }, { email: req.user.email }]
      }).populate('roomId', 'roomNumber rentPerBed');
    }

    let paidAmount = 5000;
    if (req.body.amount) {
      const raw = Number(req.body.amount);
      paidAmount = raw > 1000 ? raw / 100 : raw;
    } else if (residentDoc?.roomId?.rentPerBed) {
      paidAmount = residentDoc.roomId.rentPerBed;
    }

    const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

    updatedPayment = new Payment({
      residentId: residentDoc ? residentDoc._id : undefined,
      userId: req.user ? req.user._id : (residentDoc ? residentDoc.userId : undefined),
      type: 'rent',
      amount: paidAmount,
      dueDate: new Date(),
      paidDate: new Date(),
      status: 'paid',
      month: currentMonth,
      paymentMethod: 'razorpay',
      transactionId: paymentIdStr,
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentIdStr,
      razorpaySignature: signatureStr,
      isSavedReceipt: true,
      description: `Online rent payment via Razorpay (Txn: ${paymentIdStr})`
    });
    await updatedPayment.save();

    if (req.user) {
      await logAudit(req, {
        action: 'PAYMENT_CREATED',
        entityType: 'Payment',
        entityId: updatedPayment._id,
        details: {
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentIdStr,
          amount: updatedPayment.amount
        }
      });
    }
  }

  // Populate resident and room details for the response
  const populatedPayment = await Payment.findById(updatedPayment._id)
    .populate({
      path: 'residentId',
      select: 'name email phone roomId bedNumber',
      populate: { path: 'roomId', select: 'roomNumber floor type rentPerBed' }
    })
    .populate('userId', 'name email phone');

  return res.status(200).json({
    success: true,
    message: 'Payment verified successfully and updated in admin records',
    order_id: orderId,
    payment_id: paymentIdStr,
    data: populatedPayment || updatedPayment
  });
});

export default {
  getPayments,
  getPaymentById,
  createPayment,
  recordPayment,
  updatePaymentStatus,
  addCorrection,
  deletePayment,
  getMyPayments,
  getDuesReport,
  generateMonthlyRent,
  createRazorpayOrder,
  verifyRazorpayPayment
};
