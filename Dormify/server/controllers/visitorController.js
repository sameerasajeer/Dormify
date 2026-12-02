import Visitor from '../models/Visitor.js';
import Resident from '../models/Resident.js';
import Notice from '../models/Notice.js';
import asyncHandler from '../middleware/asyncHandler.js';

// Helper to safely parse date or time string
const parseEntryTime = (timeInput) => {
  if (!timeInput) return new Date();
  if (timeInput instanceof Date && !isNaN(timeInput.getTime())) return timeInput;

  // Attempt direct Date parse
  const parsed = new Date(timeInput);
  if (!isNaN(parsed.getTime())) return parsed;

  // Handle formats like "10:30 AM" or "14:30"
  const timeRegex = /^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i;
  const match = String(timeInput).trim().match(timeRegex);
  if (match) {
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const meridian = match[3] ? match[3].toUpperCase() : null;

    if (meridian === 'PM' && hours < 12) hours += 12;
    if (meridian === 'AM' && hours === 12) hours = 0;

    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  return new Date();
};

// @desc    Get all visitors with filters
// @route   GET /api/visitors
// @access  Protected
export const getVisitors = asyncHandler(async (req, res) => {
  const {
    date,
    residentId,
    search,
    page = 1,
    limit = 20
  } = req.query;

  const query = {};

  if (req.user.role === 'resident') {
    query.residentUserId = req.user._id;
  } else if (residentId) {
    query.residentId = residentId;
  }

  if (search) {
    query.$or = [
      { visitorName: { $regex: search.trim(), $options: 'i' } },
      { visitorPhone: { $regex: search.trim(), $options: 'i' } },
      { purpose: { $regex: search.trim(), $options: 'i' } }
    ];
  }

  if (date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    query.entryTime = { $gte: start, $lte: end };
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, parseInt(limit, 10));
  const skip = (pageNum - 1) * limitNum;

  const total = await Visitor.countDocuments(query);
  const visitors = await Visitor.find(query)
    .populate('residentId', 'name roomId bedNumber')
    .populate('residentUserId', 'name email phone')
    .populate('approvedBy', 'name')
    .sort({ entryTime: -1 })
    .skip(skip)
    .limit(limitNum);

  return res.status(200).json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum) || 1,
    count: visitors.length,
    data: visitors
  });
});

// @desc    Get single visitor by ID
// @route   GET /api/visitors/:id
// @access  Protected
export const getVisitorById = asyncHandler(async (req, res) => {
  const visitor = await Visitor.findById(req.params.id)
    .populate('residentId', 'name roomId bedNumber')
    .populate('residentUserId', 'name email phone')
    .populate('approvedBy', 'name');

  if (!visitor) {
    return res.status(404).json({
      success: false,
      message: 'Visitor record not found'
    });
  }

  const visitorUserId = visitor.residentUserId?._id || visitor.residentUserId;
  if (
    req.user.role === 'resident' &&
    visitorUserId &&
    visitorUserId.toString() !== req.user._id.toString()
  ) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Cannot view another resident visitor log'
    });
  }

  return res.status(200).json({
    success: true,
    data: visitor
  });
});

// @desc    Log or pre-register a new visitor
// @route   POST /api/visitors
// @access  Protected (Admin / Resident only; Staff blocked)
export const createVisitor = asyncHandler(async (req, res) => {
  // Staff cannot register visitors
  if (req.user.role === 'staff') {
    return res.status(403).json({
      success: false,
      message: 'Staff members cannot register visitors. Staff are only authorized to view visitor details and entry/checkout logs.'
    });
  }

  const {
    visitorName,
    visitorPhone,
    phone,
    purpose,
    idProof,
    idProofType,
    idProofNumber,
    idProofDocument,
    entryTime,
    expectedArrival,
    exitTime,
    expectedDeparture,
    residentId
  } = req.body;

  const targetPhone = (phone || visitorPhone || '').trim();
  if (!targetPhone) {
    return res.status(400).json({
      success: false,
      message: 'Visitor phone number is required'
    });
  }

  let targetResidentId;
  let targetResidentUserId;

  if (req.user.role === 'resident') {
    const resident = await Resident.findOne({ userId: req.user._id });
    if (!resident) {
      return res.status(400).json({
        success: false,
        message: 'Active resident record is required to pre-register guests'
      });
    }
    targetResidentId = resident._id;
    targetResidentUserId = req.user._id;

    // Identity Proof is required when resident pre-registers a guest
    if (!idProofNumber && !idProof) {
      return res.status(400).json({
        success: false,
        message: 'Identity proof details (e.g. Aadhaar Card, Driving Licence, PAN Card number) are mandatory for guest pre-registration.'
      });
    }
  } else {
    // Admin logging visitor at gate for a resident
    if (!residentId) {
      return res.status(400).json({
        success: false,
        message: 'Resident ID is required when admin logs a visitor'
      });
    }
    const resident = await Resident.findById(residentId);
    if (!resident) {
      return res.status(404).json({
        success: false,
        message: 'Target resident not found'
      });
    }
    targetResidentId = resident._id;
    targetResidentUserId = resident.userId;
  }

  const finalEntryTime = parseEntryTime(entryTime || expectedArrival);
  const finalExpectedDeparture = (exitTime || expectedDeparture) ? new Date(exitTime || expectedDeparture) : null;

  // When resident pre-registers, status is 'pending' admin approval.
  // Gate pass is only generated after admin's approval!
  const isAdmin = req.user.role === 'admin';
  const approvalStatus = isAdmin ? 'approved' : 'pending';
  const gatePassCode = isAdmin ? `GP-${Math.floor(100000 + Math.random() * 900000)}` : null;

  const visitor = await Visitor.create({
    residentId: targetResidentId,
    residentUserId: targetResidentUserId,
    visitorName: visitorName.trim(),
    visitorPhone: targetPhone,
    purpose: purpose.trim(),
    idProof: (idProof || idProofNumber || '').trim(),
    idProofType: idProofType || 'Aadhaar Card',
    idProofNumber: (idProofNumber || idProof || '').trim(),
    idProofDocument: idProofDocument || '',
    entryTime: finalEntryTime,
    exitTime: null,
    expectedDeparture: finalExpectedDeparture,
    approvalStatus,
    approvedBy: isAdmin ? req.user._id : null,
    approvedAt: isAdmin ? new Date() : null,
    gatePassCode
  });

  const populated = await Visitor.findById(visitor._id)
    .populate('residentId', 'name roomId bedNumber')
    .populate('residentUserId', 'name email phone')
    .populate('approvedBy', 'name');

  // If a resident pre-registers, create an urgent notification/notice for Admin
  if (!isAdmin) {
    try {
      const hostResident = await Resident.findById(targetResidentId).populate('roomId', 'roomNumber');
      const hostName = hostResident?.name || req.user.name || 'Resident';
      const roomStr = hostResident?.roomId?.roomNumber ? `Room ${hostResident.roomId.roomNumber}` : 'Hostel Resident';
      const scheduledTime = finalEntryTime ? new Date(finalEntryTime).toLocaleString('en-IN') : 'Scheduled time';

      await Notice.create({
        title: `Guest Pre-Registration: Approval Request for ${visitorName.trim()}`,
        content: `Resident ${hostName} (${roomStr}) has submitted a guest pre-registration request for ${visitorName.trim()} with ${idProofType || 'Govt ID'} (${idProofNumber || 'ID Submitted'}). Scheduled arrival: ${scheduledTime}. Purpose: ${purpose.trim()}. Requires Admin review and gate pass issuance.`,
        category: 'urgent',
        isImportant: true,
        isPublished: true,
        targetRole: 'admin',
        visitorId: visitor._id,
        createdBy: req.user._id,
        publishedAt: new Date()
      });
    } catch (noticeErr) {
      console.warn('Could not create admin notification for pre-registered guest:', noticeErr.message);
    }
  }

  return res.status(201).json({
    success: true,
    message: isAdmin
      ? 'Visitor registered and gate pass generated.'
      : 'Guest pre-registered successfully. Gate pass will be unlocked after Identity Proof is approved by the Administrator.',
    data: populated
  });
});

// @desc    Admin approve visitor & identity proof, generating gate pass
// @route   PUT /api/visitors/:id/approve
// @access  Protected (Admin only)
export const approveVisitor = asyncHandler(async (req, res) => {
  const visitor = await Visitor.findById(req.params.id);
  if (!visitor) {
    return res.status(404).json({
      success: false,
      message: 'Visitor record not found'
    });
  }

  const gatePassCode = visitor.gatePassCode || `GP-${Math.floor(100000 + Math.random() * 900000)}`;
  visitor.approvalStatus = 'approved';
  visitor.approvedBy = req.user._id;
  visitor.approvedAt = new Date();
  visitor.gatePassCode = gatePassCode;
  if (req.body.remarks) visitor.remarks = req.body.remarks;

  await visitor.save();

  // Update corresponding admin notice
  try {
    await Notice.updateMany(
      { visitorId: visitor._id },
      {
        title: `✓ Approved: Guest Gate Pass for ${visitor.visitorName} (${gatePassCode})`,
        content: `Gate pass ${gatePassCode} has been approved and issued for guest ${visitor.visitorName}.`,
        category: 'general',
        isImportant: false,
        $addToSet: { readBy: req.user._id }
      }
    );
  } catch (e) {}

  const populated = await Visitor.findById(visitor._id)
    .populate('residentId', 'name roomId bedNumber')
    .populate('residentUserId', 'name email phone')
    .populate('approvedBy', 'name');

  return res.status(200).json({
    success: true,
    message: 'Guest pre-registration & Identity Proof approved. Gate pass generated successfully.',
    data: populated
  });
});

// @desc    Admin reject visitor pre-registration
// @route   PUT /api/visitors/:id/reject
// @access  Protected (Admin only)
export const rejectVisitor = asyncHandler(async (req, res) => {
  const visitor = await Visitor.findById(req.params.id);
  if (!visitor) {
    return res.status(404).json({
      success: false,
      message: 'Visitor record not found'
    });
  }

  visitor.approvalStatus = 'rejected';
  visitor.rejectionReason = req.body.reason || req.body.remarks || 'Identity proof could not be verified by hostel administration';
  visitor.approvedBy = req.user._id;

  await visitor.save();

  // Update corresponding admin notice
  try {
    await Notice.updateMany(
      { visitorId: visitor._id },
      {
        title: `✕ Rejected: Guest Pre-Registration for ${visitor.visitorName}`,
        content: `Guest pre-registration for ${visitor.visitorName} was rejected. Reason: ${visitor.rejectionReason}`,
        category: 'general',
        isImportant: false,
        $addToSet: { readBy: req.user._id }
      }
    );
  } catch (e) {}

  const populated = await Visitor.findById(visitor._id)
    .populate('residentId', 'name roomId bedNumber')
    .populate('residentUserId', 'name email phone')
    .populate('approvedBy', 'name');

  return res.status(200).json({
    success: true,
    message: 'Visitor pre-registration has been rejected.',
    data: populated
  });
});

// @desc    Admin edit visitor entry/exit times
// @route   PUT /api/visitors/:id
// @access  Protected (Admin only)
export const updateVisitor = asyncHandler(async (req, res) => {
  const { visitorName, visitorPhone, phone, purpose, entryTime, exitTime, remarks } = req.body;

  const visitor = await Visitor.findById(req.params.id);
  if (!visitor) {
    return res.status(404).json({
      success: false,
      message: 'Visitor record not found'
    });
  }

  if (visitorName !== undefined) visitor.visitorName = visitorName.trim();
  if (phone || visitorPhone) visitor.visitorPhone = (phone || visitorPhone).trim();
  if (purpose !== undefined) visitor.purpose = purpose.trim();
  if (entryTime !== undefined) visitor.entryTime = parseEntryTime(entryTime);
  if (exitTime !== undefined) visitor.exitTime = exitTime ? new Date(exitTime) : null;
  if (remarks !== undefined) visitor.remarks = remarks.trim();

  await visitor.save();

  const populated = await Visitor.findById(visitor._id)
    .populate('residentId', 'name roomId bedNumber')
    .populate('residentUserId', 'name email phone');

  return res.status(200).json({
    success: true,
    message: 'Visitor record updated successfully',
    data: populated
  });
});

// @desc    Check out a visitor
// @route   PUT /api/visitors/:id/checkout
// @access  Protected
export const checkOutVisitor = asyncHandler(async (req, res) => {
  const visitor = await Visitor.findById(req.params.id);
  if (!visitor) {
    return res.status(404).json({
      success: false,
      message: 'Visitor record not found'
    });
  }

  if (
    req.user.role === 'resident' &&
    visitor.residentUserId.toString() !== req.user._id.toString()
  ) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Cannot checkout another resident visitor'
    });
  }

  if (visitor.exitTime) {
    return res.status(400).json({
      success: false,
      message: 'Visitor is already checked out'
    });
  }

  visitor.exitTime = new Date();
  await visitor.save();

  const populated = await Visitor.findById(visitor._id)
    .populate('residentId', 'name roomId bedNumber')
    .populate('residentUserId', 'name email phone');

  return res.status(200).json({
    success: true,
    message: 'Visitor checked out successfully',
    data: populated
  });
});

// @desc    Get my visitors (Resident)
// @route   GET /api/visitors/my
// @access  Protected (Resident only)
export const getMyVisitors = asyncHandler(async (req, res) => {
  const visitors = await Visitor.find({ residentUserId: req.user._id })
    .populate('residentId', 'name roomId bedNumber')
    .sort({ entryTime: -1 });

  const activeVisitorsCount = visitors.filter((v) => !v.exitTime).length;

  return res.status(200).json({
    success: true,
    activeVisitorsCount,
    totalCount: visitors.length,
    data: visitors
  });
});

// @desc    Get visitors who entered today
// @route   GET /api/visitors/today
// @access  Protected (Admin & Staff)
export const getTodayVisitors = asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const visitors = await Visitor.find({
    entryTime: { $gte: today }
  })
    .populate('residentId', 'name roomId bedNumber')
    .populate('residentUserId', 'name email phone')
    .populate('approvedBy', 'name')
    .sort({ entryTime: -1 });

  const currentlyInside = visitors.filter((v) => !v.exitTime).length;

  return res.status(200).json({
    success: true,
    count: visitors.length,
    currentlyInside,
    data: visitors
  });
});

// @desc    Delete visitor entry (Admin or owning Resident)
// @route   DELETE /api/visitors/:id
// @access  Protected (Admin & Resident)
export const deleteVisitor = asyncHandler(async (req, res) => {
  const visitor = await Visitor.findById(req.params.id);
  if (!visitor) {
    return res.status(404).json({
      success: false,
      message: 'Visitor record not found'
    });
  }

  // If user is resident, verify ownership
  if (req.user.role === 'resident') {
    const isDirectUser = visitor.residentUserId && visitor.residentUserId.toString() === req.user._id.toString();
    let isResidentOwner = false;

    if (!isDirectUser) {
      const resident = await Resident.findOne({ userId: req.user._id });
      if (resident && visitor.residentId && visitor.residentId.toString() === resident._id.toString()) {
        isResidentOwner = true;
      }
    }

    if (!isDirectUser && !isResidentOwner) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this guest record'
      });
    }
  }

  await Visitor.findByIdAndDelete(req.params.id);
  try {
    await Notice.deleteMany({ visitorId: req.params.id });
  } catch (e) {}

  return res.status(200).json({
    success: true,
    message: 'Visitor history record deleted successfully',
    data: { id: req.params.id }
  });
});

// @desc    Clear all my visitor history (Resident)
// @route   DELETE /api/visitors/my/all
// @access  Protected (Resident)
export const clearMyVisitors = asyncHandler(async (req, res) => {
  const resident = await Resident.findOne({ userId: req.user._id });
  const orConditions = [{ residentUserId: req.user._id }];
  if (resident) {
    orConditions.push({ residentId: resident._id });
  }

  const result = await Visitor.deleteMany({ $or: orConditions });

  return res.status(200).json({
    success: true,
    message: `Successfully deleted ${result.deletedCount} visitor record(s) from your history`,
    deletedCount: result.deletedCount
  });
});

export default {
  getVisitors,
  getVisitorById,
  createVisitor,
  updateVisitor,
  deleteVisitor,
  clearMyVisitors,
  checkOutVisitor,
  approveVisitor,
  rejectVisitor,
  getMyVisitors,
  getTodayVisitors
};
