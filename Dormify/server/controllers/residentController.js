import Resident from '../models/Resident.js';
import User from '../models/User.js';
import Room from '../models/Room.js';
import Payment from '../models/Payment.js';
import { generateTempPassword } from './authController.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { logAudit } from '../utils/auditLogger.js';

// @desc    Get all residents with search & filter
// @route   GET /api/residents
// @access  Protected (Admin & Staff)
export const getResidents = asyncHandler(async (req, res) => {
  const { status, roomId, search, page = 1, limit = 20 } = req.query;

  const query = {};

  if (status && status !== 'All') {
    query.status = status.toLowerCase();
  }
  if (roomId) {
    query.roomId = roomId;
  }
  if (search) {
    query.$or = [
      { name: { $regex: search.trim(), $options: 'i' } },
      { email: { $regex: search.trim(), $options: 'i' } },
      { phone: { $regex: search.trim(), $options: 'i' } },
      { bedNumber: { $regex: search.trim(), $options: 'i' } }
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, parseInt(limit, 10));
  const skip = (pageNum - 1) * limitNum;

  const total = await Resident.countDocuments(query);
  const residents = await Resident.find(query)
    .populate('userId', 'name email phone role isActive')
    .populate('roomId', 'roomNumber floor type capacity rentPerBed status')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  // Sanitization for staff: basic details only
  if (req.user.role === 'staff') {
    const sanitized = residents.map((r) => ({
      _id: r._id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      roomId: r.roomId,
      bedNumber: r.bedNumber,
      status: r.status,
      checkInDate: r.checkInDate
    }));

    return res.status(200).json({
      success: true,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      count: sanitized.length,
      data: sanitized
    });
  }

  return res.status(200).json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum) || 1,
    count: residents.length,
    data: residents
  });
});

// @desc    Get single resident details by ID
// @route   GET /api/residents/:id
// @access  Protected (Admin, Staff, or self-resident)
export const getResidentById = asyncHandler(async (req, res) => {
  const resident = await Resident.findById(req.params.id)
    .populate('userId', 'name email phone role isActive profilePhoto address')
    .populate('roomId', 'roomNumber floor type capacity rentPerBed status amenities');

  if (!resident) {
    return res.status(404).json({
      success: false,
      message: 'Resident not found'
    });
  }

  // Resident can only view their own profile
  if (req.user.role === 'resident' && resident.userId._id.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Cannot view another resident profile'
    });
  }

  // Sanitization for staff: strictly name, room, bed, phone (no ID number, guardian, address, email, payments)
  if (req.user.role === 'staff') {
    return res.status(200).json({
      success: true,
      data: {
        _id: resident._id,
        name: resident.name,
        roomId: resident.roomId,
        bedNumber: resident.bedNumber,
        phone: resident.phone
      }
    });
  }

  // Fetch payments summary for admin
  const payments = await Payment.find({ residentId: resident._id }).sort({ dueDate: -1 });

  const totalPaid = payments
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalPending = payments
    .filter((p) => p.status === 'pending' || p.status === 'overdue')
    .reduce((sum, p) => sum + p.amount, 0);

  const residentObj = resident.toObject();
  residentObj.payments = payments;
  residentObj.paymentSummary = {
    totalPaid,
    totalPending,
    totalCount: payments.length
  };

  return res.status(200).json({
    success: true,
    data: residentObj
  });
});

// @desc    Create resident (generates random password with mustChangePassword: true)
// @route   POST /api/residents
// @access  Protected (Admin only)
export const createResident = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone,
    roomId,
    bedNumber,
    emergencyContact,
    address,
    idType,
    idNumber,
    checkInDate,
    photoUrl
  } = req.body;

  const cleanEmail = email.toLowerCase().trim();

  // Check if user already exists
  let user = await User.findOne({ email: cleanEmail });

  let tempPassword = null;

  if (user) {
    if (user.role !== 'resident') {
      return res.status(400).json({
        success: false,
        message: `Cannot attach resident profile to a user with role '${user.role}'`
      });
    }
    const existingResident = await Resident.findOne({ userId: user._id });
    if (existingResident) {
      return res.status(400).json({
        success: false,
        message: 'A resident record is already associated with this user email'
      });
    }
  } else {
    // Generate secure random temporary password
    tempPassword = generateTempPassword();

    user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: tempPassword,
      role: 'resident',
      phone: phone ? phone.trim() : '',
      address: address ? address.trim() : '',
      profilePhoto: photoUrl || '',
      isActive: true,
      mustChangePassword: true
    });
  }

  // Validate room & capacity if roomId provided
  let assignedRoom = null;
  if (roomId) {
    assignedRoom = await Room.findById(roomId);
    if (!assignedRoom) {
      return res.status(404).json({
        success: false,
        message: 'Specified room not found'
      });
    }

    if (assignedRoom.status === 'maintenance') {
      return res.status(400).json({
        success: false,
        message: `Room ${assignedRoom.roomNumber} is currently under maintenance`
      });
    }

    const activeInRoom = await Resident.countDocuments({
      roomId: assignedRoom._id,
      status: 'active'
    });

    if (activeInRoom >= assignedRoom.capacity) {
      return res.status(400).json({
        success: false,
        message: `Room ${assignedRoom.roomNumber} is already at full capacity`
      });
    }
  }

  const cleanBedNumber = bedNumber ? bedNumber.toString().trim() : null;

  if (assignedRoom && cleanBedNumber) {
    const targetBed = assignedRoom.beds.find((b) => b.bedNumber === cleanBedNumber);
    if (!targetBed) {
      return res.status(400).json({
        success: false,
        message: `Bed ${cleanBedNumber} does not exist in Room ${assignedRoom.roomNumber}`
      });
    }
    if (targetBed.status !== 'available') {
      return res.status(400).json({
        success: false,
        message: `Bed ${cleanBedNumber} in Room ${assignedRoom.roomNumber} is already ${targetBed.status}`
      });
    }
  }

  const resident = await Resident.create({
    userId: user._id,
    roomId: assignedRoom ? assignedRoom._id : null,
    bedNumber: cleanBedNumber,
    name: name.trim(),
    email: cleanEmail,
    phone: phone ? phone.trim() : '',
    emergencyContact: emergencyContact || { name: '', phone: '', relation: '' },
    address: address ? address.trim() : '',
    idType: idType || 'nationalId',
    idNumber: idNumber ? idNumber.trim() : '',
    checkInDate: checkInDate ? new Date(checkInDate) : new Date(),
    status: assignedRoom && cleanBedNumber ? 'active' : 'pending',
    photoUrl: photoUrl || '',
    createdBy: req.user._id
  });

  // Mark bed occupied in room
  if (assignedRoom && cleanBedNumber) {
    const targetBed = assignedRoom.beds.find((b) => b.bedNumber === cleanBedNumber);
    if (targetBed) {
      targetBed.status = 'occupied';
      targetBed.residentId = resident._id;
      await assignedRoom.save();
    }
  }

  await logAudit(req, {
    action: 'RESIDENT_CREATED',
    entityType: 'Resident',
    entityId: resident._id,
    details: {
      residentName: resident.name,
      email: resident.email,
      roomNumber: assignedRoom?.roomNumber,
      bedNumber: cleanBedNumber
    }
  });

  const populated = await Resident.findById(resident._id)
    .populate('userId', 'name email phone role isActive mustChangePassword')
    .populate('roomId', 'roomNumber floor type capacity rentPerBed status');

  return res.status(201).json({
    success: true,
    message: 'Resident and User account created successfully',
    data: populated,
    ...(tempPassword
      ? {
          credentials: {
            email: cleanEmail,
            temporaryPassword: tempPassword,
            notice: 'Please provide this temporary password to the resident. It will not be shown again.'
          }
        }
      : {})
  });
});

// @desc    Update resident details (whitelisted fields only)
// @route   PUT /api/residents/:id
// @access  Protected (Admin only)
export const updateResident = asyncHandler(async (req, res) => {
  const resident = await Resident.findById(req.params.id);
  if (!resident) {
    return res.status(404).json({
      success: false,
      message: 'Resident not found'
    });
  }

  const {
    name,
    phone,
    emergencyContact,
    address,
    idType,
    idNumber,
    photoUrl,
    status
  } = req.body;

  if (name !== undefined) resident.name = name.trim();
  if (phone !== undefined) resident.phone = phone.trim();
  if (emergencyContact !== undefined) resident.emergencyContact = emergencyContact;
  if (address !== undefined) resident.address = address.trim();
  if (idType !== undefined) resident.idType = idType;
  if (idNumber !== undefined) resident.idNumber = idNumber.trim();
  if (photoUrl !== undefined) resident.photoUrl = photoUrl;
  if (status !== undefined) resident.status = status;

  await resident.save();

  // Sync basic fields with User document
  await User.findByIdAndUpdate(resident.userId, {
    ...(name !== undefined ? { name: resident.name } : {}),
    ...(phone !== undefined ? { phone: resident.phone } : {}),
    ...(address !== undefined ? { address: resident.address } : {}),
    ...(photoUrl !== undefined ? { profilePhoto: resident.photoUrl } : {})
  });

  const updatedResident = await Resident.findById(resident._id)
    .populate('userId', 'name email phone role isActive')
    .populate('roomId', 'roomNumber floor type capacity rentPerBed status');

  return res.status(200).json({
    success: true,
    message: 'Resident updated successfully',
    data: updatedResident
  });
});

// @desc    Check-out resident with unpaid dues confirmation check
// @route   PUT /api/residents/:id/checkout
// @access  Protected (Admin only)
export const checkOut = asyncHandler(async (req, res) => {
  const resident = await Resident.findById(req.params.id);
  if (!resident) {
    return res.status(404).json({
      success: false,
      message: 'Resident not found'
    });
  }

  if (resident.status === 'checkedOut') {
    return res.status(400).json({
      success: false,
      message: 'Resident is already checked out'
    });
  }

  // Check for unpaid dues (pending or overdue)
  const unpaidDuesCount = await Payment.countDocuments({
    residentId: resident._id,
    status: { $in: ['pending', 'overdue'] }
  });

  const { confirmUnpaidDues } = req.body || {};

  if (unpaidDuesCount > 0 && confirmUnpaidDues !== true) {
    return res.status(400).json({
      success: false,
      requiresConfirmation: true,
      unpaidCount: unpaidDuesCount,
      message: `Resident has ${unpaidDuesCount} unpaid payment record(s). Cannot check out without explicit confirmation (confirmUnpaidDues: true).`
    });
  }

  const previousRoomId = resident.roomId;
  const previousBedNumber = resident.bedNumber;

  // Free bed in room
  if (previousRoomId) {
    const room = await Room.findById(previousRoomId);
    if (room && room.beds) {
      const bed = room.beds.find(
        (b) =>
          b.bedNumber === previousBedNumber ||
          (b.residentId && b.residentId.toString() === resident._id.toString())
      );
      if (bed) {
        bed.status = 'available';
        bed.residentId = null;
        room.markModified('beds');
        await room.save();
      }
    }
  }

  resident.status = 'checkedOut';
  resident.checkOutDate = new Date();
  resident.roomId = null;
  resident.bedNumber = null;
  await resident.save();

  await logAudit(req, {
    action: 'RESIDENT_CHECKOUT',
    entityType: 'Resident',
    entityId: resident._id,
    details: {
      residentName: resident.name,
      unpaidDuesConfirmed: unpaidDuesCount > 0,
      unpaidDuesCount
    }
  });

  return res.status(200).json({
    success: true,
    message: 'Resident checked out successfully',
    data: resident
  });
});

// @desc    Check-in resident
// @route   PUT /api/residents/:id/checkin
// @access  Protected (Admin only)
export const checkIn = asyncHandler(async (req, res) => {
  const resident = await Resident.findById(req.params.id);
  if (!resident) {
    return res.status(404).json({
      success: false,
      message: 'Resident not found'
    });
  }

  const { checkInDate } = req.body || {};
  resident.checkInDate = checkInDate ? new Date(checkInDate) : new Date();

  // Resident is active if they have a bed allocated
  if (resident.roomId && resident.bedNumber) {
    resident.status = 'active';
  }
  await resident.save();

  await logAudit(req, {
    action: 'RESIDENT_CHECKIN',
    entityType: 'Resident',
    entityId: resident._id,
    details: {
      residentName: resident.name,
      checkInDate: resident.checkInDate
    }
  });

  return res.status(200).json({
    success: true,
    message: `Resident ${resident.name} checked in successfully`,
    data: resident
  });
});

// @desc    Get own resident profile
// @route   GET /api/residents/my-profile
// @access  Protected (Resident only)
export const getMyProfile = asyncHandler(async (req, res) => {
  const resident = await Resident.findOne({ userId: req.user._id })
    .populate('userId', 'name email phone address profilePhoto role')
    .populate('roomId', 'roomNumber floor type capacity rentPerBed amenities status description images');

  if (!resident) {
    return res.status(404).json({
      success: false,
      message: 'Resident profile not found for the current user'
    });
  }

  return res.status(200).json({
    success: true,
    data: resident
  });
});

export default {
  getResidents,
  getResidentById,
  createResident,
  updateResident,
  checkIn,
  checkOut,
  getMyProfile
};
