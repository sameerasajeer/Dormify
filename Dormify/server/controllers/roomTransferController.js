import RoomTransfer from '../models/RoomTransfer.js';
import Resident from '../models/Resident.js';
import Room from '../models/Room.js';
import Notice from '../models/Notice.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { logAudit } from '../utils/auditLogger.js';

// @desc    Create a new room transfer request
// @route   POST /api/room-transfers
// @access  Protected (Resident)
export const createTransferRequest = asyncHandler(async (req, res) => {
  const { toRoomId, toBedNumber, reason } = req.body;

  if (!toRoomId || !toBedNumber || !reason || !reason.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Please provide destination room, target bed number, and reason for transfer.'
    });
  }

  // 1. Locate current resident
  let resident = await Resident.findOne({ userId: req.user._id }).populate('roomId');
  if (!resident) {
    resident = await Resident.findOne({ email: req.user.email }).populate('roomId');
  }

  let currentRoom = resident?.roomId;
  let currentBed = resident?.bedNumber;

  if (!currentRoom || !currentBed) {
    // Check if resident is assigned in any Room beds
    const assignedRoom = await Room.findOne({
      'beds.residentId': resident?._id || req.user._id
    });
    if (assignedRoom) {
      currentRoom = assignedRoom;
      const bed = assignedRoom.beds.find(
        (b) => b.residentId && b.residentId.toString() === (resident?._id || req.user._id).toString()
      );
      if (bed) currentBed = bed.bedNumber;
    }
  }

  if (!currentRoom) {
    return res.status(400).json({
      success: false,
      message: 'You must have an allocated room in the hostel to request a room transfer.'
    });
  }

  const currentFromRoomId = currentRoom._id || currentRoom;
  const currentFromBedNumber = currentBed || 'A';

  if (!resident) {
    resident = await Resident.create({
      userId: req.user._id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone || '',
      roomId: currentFromRoomId,
      bedNumber: currentFromBedNumber,
      status: 'active'
    });
  } else {
    let needsSave = false;
    if (!resident.roomId) {
      resident.roomId = currentFromRoomId;
      needsSave = true;
    }
    if (!resident.bedNumber) {
      resident.bedNumber = currentFromBedNumber;
      needsSave = true;
    }
    if (resident.status !== 'active') {
      resident.status = 'active';
      needsSave = true;
    }
    if (needsSave) {
      await resident.save();
    }
  }

  // 2. Prevent duplicate pending requests
  const existingPending = await RoomTransfer.findOne({
    $or: [{ residentId: resident._id }, { userId: req.user._id }],
    status: 'pending'
  });

  if (existingPending) {
    return res.status(400).json({
      success: false,
      message: 'You already have a pending room transfer request under review by the administrator.'
    });
  }

  // 3. Validate destination room & bed
  const toRoom = await Room.findById(toRoomId);
  if (!toRoom) {
    return res.status(404).json({
      success: false,
      message: 'Destination room not found.'
    });
  }

  if (toRoom.status === 'maintenance') {
    return res.status(400).json({
      success: false,
      message: `Destination Room ${toRoom.roomNumber} is currently under maintenance.`
    });
  }

  // Cannot transfer to same room & bed
  if (
    currentFromRoomId.toString() === toRoom._id.toString() &&
    currentFromBedNumber.trim().toUpperCase() === toBedNumber.trim().toUpperCase()
  ) {
    return res.status(400).json({
      success: false,
      message: 'Target bed is already your current allocated bed.'
    });
  }

  const cleanToBed = toBedNumber.toString().trim();
  const targetBed = toRoom.beds?.find((b) => b.bedNumber === cleanToBed);
  if (!targetBed) {
    return res.status(400).json({
      success: false,
      message: `Bed ${cleanToBed} does not exist in destination Room ${toRoom.roomNumber}.`
    });
  }

  if (targetBed.status !== 'available') {
    return res.status(400).json({
      success: false,
      message: `Bed ${cleanToBed} in Room ${toRoom.roomNumber} is currently occupied.`
    });
  }

  const fromRoomNumber = resident.roomId?.roomNumber || currentRoom?.roomNumber || 'Current Room';

  // 4. Create transfer request record
  const transfer = await RoomTransfer.create({
    residentId: resident._id,
    userId: req.user._id,
    fromRoomId: currentFromRoomId,
    fromBedNumber: currentFromBedNumber,
    toRoomId: toRoom._id,
    toBedNumber: cleanToBed,
    reason: reason.trim(),
    status: 'pending'
  });

  // 5. Create notification Notice for Admin & Staff
  try {
    await Notice.create({
      title: `Room Transfer Request: ${resident.name} (Room ${fromRoomNumber} → Room ${toRoom.roomNumber})`,
      content: `Resident ${resident.name} has submitted a room transfer request to relocate from Room ${fromRoomNumber} (Bed ${currentFromBedNumber}) to Room ${toRoom.roomNumber} (Bed ${cleanToBed}). Reason: "${reason.trim()}". Please review and approve/reject under Hostel Controls.`,
      category: 'general',
      priority: 'high',
      isImportant: true,
      isPublished: true,
      createdBy: req.user._id,
      publishedAt: new Date()
    });
  } catch (err) {
    console.warn('Notice creation failed for room transfer:', err.message);
  }

  await logAudit(req, {
    action: 'ROOM_TRANSFER_REQUESTED',
    entityType: 'RoomTransfer',
    entityId: transfer._id,
    details: {
      residentId: resident._id,
      residentName: resident.name,
      fromRoom: fromRoomNumber,
      fromBed: currentFromBedNumber,
      toRoom: toRoom.roomNumber,
      toBed: cleanToBed,
      reason: reason.trim()
    }
  });

  return res.status(201).json({
    success: true,
    message: 'Room transfer request submitted successfully to the administrator.',
    data: transfer
  });
});

// @desc    Get current resident's transfer requests
// @route   GET /api/room-transfers/my
// @access  Protected (Resident)
export const getMyTransfers = asyncHandler(async (req, res) => {
  const transfers = await RoomTransfer.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .populate('fromRoomId', 'roomNumber floor type rentPerBed')
    .populate('toRoomId', 'roomNumber floor type rentPerBed')
    .populate('reviewedBy', 'name');

  return res.status(200).json({
    success: true,
    count: transfers.length,
    data: transfers
  });
});

// @desc    Get all transfer requests (Admin view) with real-time bed availability check
// @route   GET /api/room-transfers
// @access  Protected (Admin only)
export const getTransfers = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const transfers = await RoomTransfer.find(filter)
    .sort({ createdAt: -1 })
    .populate('residentId', 'name phone email photoUrl')
    .populate('userId', 'name email phone')
    .populate('fromRoomId', 'roomNumber floor type rentPerBed beds')
    .populate('toRoomId', 'roomNumber floor type rentPerBed beds')
    .populate('reviewedBy', 'name email');

  // Compute live availability for each pending request
  const transfersWithLiveStatus = transfers.map((t) => {
    const tObj = t.toObject();
    if (t.toRoomId && t.toRoomId.beds) {
      const targetBed = t.toRoomId.beds.find((b) => b.bedNumber === t.toBedNumber);
      tObj.isTargetBedAvailable = Boolean(targetBed && targetBed.status === 'available');
      tObj.targetBedCurrentStatus = targetBed ? targetBed.status : 'notFound';
    } else {
      tObj.isTargetBedAvailable = false;
      tObj.targetBedCurrentStatus = 'unknown';
    }
    return tObj;
  });

  return res.status(200).json({
    success: true,
    count: transfersWithLiveStatus.length,
    data: transfersWithLiveStatus
  });
});

// @desc    Approve room transfer request & relocate resident
// @route   PUT /api/room-transfers/:id/approve
// @access  Protected (Admin only)
export const approveTransfer = asyncHandler(async (req, res) => {
  const transfer = await RoomTransfer.findById(req.params.id)
    .populate('residentId')
    .populate('fromRoomId')
    .populate('toRoomId');

  if (!transfer) {
    return res.status(404).json({
      success: false,
      message: 'Transfer request not found.'
    });
  }

  if (transfer.status !== 'pending') {
    return res.status(400).json({
      success: false,
      message: `Cannot approve: transfer request is already ${transfer.status}.`
    });
  }

  const { residentId, fromRoomId, toRoomId, toBedNumber } = transfer;

  const resident = await Resident.findById(residentId._id || residentId);
  if (!resident) {
    return res.status(404).json({
      success: false,
      message: 'Resident record not found.'
    });
  }

  const toRoom = await Room.findById(toRoomId._id || toRoomId);
  if (!toRoom) {
    return res.status(404).json({
      success: false,
      message: 'Destination room not found.'
    });
  }

  if (toRoom.status === 'maintenance') {
    return res.status(400).json({
      success: false,
      message: `Destination Room ${toRoom.roomNumber} is currently under maintenance.`
    });
  }

  const cleanToBed = toBedNumber.trim();
  const targetBed = toRoom.beds.find((b) => b.bedNumber === cleanToBed);
  if (!targetBed) {
    return res.status(400).json({
      success: false,
      message: `Bed ${cleanToBed} does not exist in destination Room ${toRoom.roomNumber}.`
    });
  }

  // Re-verify availability
  if (targetBed.status !== 'available' && targetBed.residentId?.toString() !== resident._id.toString()) {
    return res.status(400).json({
      success: false,
      message: `Cannot approve: Bed ${cleanToBed} in Room ${toRoom.roomNumber} is no longer available (currently ${targetBed.status}).`
    });
  }

  // 1. Release previous bed in old room
  let previousRoomNumber = null;
  const fromRoom = fromRoomId ? await Room.findById(fromRoomId._id || fromRoomId) : null;
  if (fromRoom && fromRoom.beds) {
    previousRoomNumber = fromRoom.roomNumber;
    const oldBed = fromRoom.beds.find(
      (b) =>
        b.bedNumber === resident.bedNumber ||
        (b.residentId && b.residentId.toString() === resident._id.toString())
    );
    if (oldBed) {
      oldBed.status = 'available';
      oldBed.residentId = null;
      fromRoom.markModified('beds');
      await fromRoom.save();
    }
  }

  // 2. Assign target bed in new room
  targetBed.status = 'occupied';
  targetBed.residentId = resident._id;
  toRoom.markModified('beds');
  await toRoom.save();

  // 3. Update resident profile to destination room & bed
  resident.roomId = toRoom._id;
  resident.bedNumber = cleanToBed;
  resident.status = 'active';
  await resident.save();

  // 4. Mark transfer request as approved
  transfer.status = 'approved';
  transfer.adminNotes = req.body.adminNotes || 'Approved by hostel administration';
  transfer.reviewedBy = req.user._id;
  transfer.reviewedAt = new Date();
  await transfer.save();

  // 5. Create confirmation Notice for the Resident
  try {
    await Notice.create({
      title: `✅ Room Transfer Approved: Moved to Room ${toRoom.roomNumber} (Bed ${cleanToBed})`,
      content: `Congratulations ${resident.name}! Your room transfer request has been officially approved by the hostel administrator. You have been relocated from Room ${previousRoomNumber || 'Previous Room'} to Room ${toRoom.roomNumber} (Bed ${cleanToBed}, Floor ${toRoom.floor}). Your previous bed has been released and all your hostel profile details now reflect your new room. Please collect your keys from the Warden Desk.`,
      category: 'general',
      priority: 'high',
      isImportant: true,
      isPublished: true,
      createdBy: req.user._id,
      publishedAt: new Date()
    });
  } catch (err) {
    console.warn('Notice creation failed for room transfer approval:', err.message);
  }

  // 6. Audit Log
  await logAudit(req, {
    action: 'ROOM_TRANSFER_APPROVED',
    entityType: 'RoomTransfer',
    entityId: transfer._id,
    details: {
      residentId: resident._id,
      residentName: resident.name,
      fromRoom: previousRoomNumber,
      fromBed: transfer.fromBedNumber,
      toRoom: toRoom.roomNumber,
      toBed: cleanToBed
    }
  });

  return res.status(200).json({
    success: true,
    message: `Room transfer approved! Resident moved to Room ${toRoom.roomNumber} (Bed ${cleanToBed}). Previous allocation released.`,
    data: transfer
  });
});

// @desc    Reject room transfer request
// @route   PUT /api/room-transfers/:id/reject
// @access  Protected (Admin only)
export const rejectTransfer = asyncHandler(async (req, res) => {
  const transfer = await RoomTransfer.findById(req.params.id)
    .populate('residentId')
    .populate('toRoomId');

  if (!transfer) {
    return res.status(404).json({
      success: false,
      message: 'Transfer request not found.'
    });
  }

  if (transfer.status !== 'pending') {
    return res.status(400).json({
      success: false,
      message: `Cannot reject: transfer request is already ${transfer.status}.`
    });
  }

  transfer.status = 'rejected';
  transfer.adminNotes = req.body.adminNotes || 'Declined due to hostel occupancy requirements.';
  transfer.reviewedBy = req.user._id;
  transfer.reviewedAt = new Date();
  await transfer.save();

  // Create notification notice for resident
  try {
    const resident = transfer.residentId;
    await Notice.create({
      title: `Room Transfer Request Declined`,
      content: `Your request to transfer to Room ${transfer.toRoomId?.roomNumber || ''} (Bed ${transfer.toBedNumber}) could not be accommodated at this time. Note from administration: "${transfer.adminNotes}". You remain assigned to your current room.`,
      category: 'general',
      priority: 'medium',
      isImportant: false,
      isPublished: true,
      createdBy: req.user._id,
      publishedAt: new Date()
    });
  } catch (err) {
    console.warn('Notice creation failed for room transfer rejection:', err.message);
  }

  await logAudit(req, {
    action: 'ROOM_TRANSFER_REJECTED',
    entityType: 'RoomTransfer',
    entityId: transfer._id,
    details: {
      residentId: transfer.residentId?._id,
      adminNotes: transfer.adminNotes
    }
  });

  return res.status(200).json({
    success: true,
    message: 'Room transfer request has been rejected.',
    data: transfer
  });
});

