import Room from '../models/Room.js';
import Resident from '../models/Resident.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { logAudit } from '../utils/auditLogger.js';

// @desc    Get all rooms with filters & occupancy count
// @route   GET /api/rooms
// @access  Protected
export const getRooms = asyncHandler(async (req, res) => {
  const {
    floor,
    type,
    status,
    search,
    page = 1,
    limit = 20
  } = req.query;

  const query = {};

  if (floor !== undefined && floor !== '') {
    query.floor = Number(floor);
  }
  if (type) {
    query.type = type;
  }
  if (status) {
    query.status = status;
  }
  if (search) {
    query.$or = [
      { roomNumber: { $regex: search.trim(), $options: 'i' } },
      { description: { $regex: search.trim(), $options: 'i' } }
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, parseInt(limit, 10));
  const skip = (pageNum - 1) * limitNum;

  const total = await Room.countDocuments(query);
  const rooms = await Room.find(query)
    .sort({ floor: 1, roomNumber: 1 })
    .skip(skip)
    .limit(limitNum);

  const roomIds = rooms.map((r) => r._id);
  const occupancyAgg = await Resident.aggregate([
    { $match: { roomId: { $in: roomIds }, status: 'active' } },
    { $group: { _id: '$roomId', count: { $sum: 1 } } }
  ]);

  const countMap = {};
  occupancyAgg.forEach((item) => {
    countMap[item._id.toString()] = item.count;
  });

  const roomsWithOccupancy = rooms.map((room) => {
    const roomObj = room.toObject();
    const count = countMap[room._id.toString()] || 0;
    roomObj.occupiedCount = count;
    roomObj.occupiedBeds = count;
    return roomObj;
  });

  return res.status(200).json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum) || 1,
    count: roomsWithOccupancy.length,
    data: roomsWithOccupancy
  });
});

// @desc    Get single room by ID with sanitized resident details
// @route   GET /api/rooms/:id
// @access  Protected
export const getRoomById = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) {
    return res.status(404).json({
      success: false,
      message: 'Room not found'
    });
  }

  const activeResidents = await Resident.find({
    roomId: room._id,
    status: 'active'
  }).populate(
    'userId',
    req.user.role === 'admin'
      ? 'name email phone profilePhoto role'
      : 'name profilePhoto' // Privacy: non-admins do not see roommates' private contact details
  );

  const roomObj = room.toObject();
  roomObj.occupiedCount = activeResidents.length;
  roomObj.occupiedBeds = activeResidents.length;
  if (req.user.role === 'admin') {
    roomObj.residents = activeResidents;
  } else if (req.user.role === 'staff') {
    roomObj.residents = activeResidents.map((r) => ({
      _id: r._id,
      name: r.name,
      bedNumber: r.bedNumber
    }));
  } else {
    // Resident: Roommates' email/phone is never leaked; shows only occupied/free per bed
    roomObj.residents = [];
    if (Array.isArray(roomObj.beds)) {
      roomObj.beds = roomObj.beds.map((b) => ({
        bedNumber: b.bedNumber,
        status: b.status === 'occupied' ? 'occupied' : b.status === 'maintenance' ? 'maintenance' : 'available'
      }));
    }
  }

  return res.status(200).json({
    success: true,
    data: roomObj
  });
});

// @desc    Create a new room
// @route   POST /api/rooms
// @access  Protected (Admin only)
export const createRoom = asyncHandler(async (req, res) => {
  const { roomNumber, floor, type, capacity, rentPerBed, amenities, status, description, images, beds } = req.body;

  const existingRoom = await Room.findOne({ roomNumber: roomNumber.trim() });
  if (existingRoom) {
    return res.status(400).json({
      success: false,
      message: `Room with number ${roomNumber} already exists`
    });
  }

  let formattedBeds = undefined;
  if (Array.isArray(beds) && beds.length > 0) {
    formattedBeds = beds.map((b, idx) => {
      const bNum = typeof b === 'string' ? b.trim() : (b.bedNumber ? b.bedNumber.trim() : `${roomNumber.trim()}-${String.fromCharCode(65 + idx)}`);
      return {
        bedNumber: bNum,
        status: (typeof b === 'object' && b.status) ? b.status : 'available',
        residentId: null
      };
    });
  }

  const effectiveCapacity = formattedBeds ? formattedBeds.length : Number(capacity || 1);

  const room = await Room.create({
    roomNumber: roomNumber.trim(),
    floor: Number(floor),
    type: type.toLowerCase(),
    capacity: effectiveCapacity,
    rentPerBed: Number(rentPerBed),
    amenities: Array.isArray(amenities) ? amenities : [],
    status: status || 'available',
    description: description ? description.trim() : '',
    images: Array.isArray(images) ? images : [],
    beds: formattedBeds
  });

  await logAudit(req, {
    action: 'ROOM_CREATED',
    entityType: 'Room',
    entityId: room._id,
    details: {
      roomNumber: room.roomNumber,
      floor: room.floor,
      type: room.type,
      capacity: room.capacity,
      rentPerBed: room.rentPerBed
    }
  });

  return res.status(201).json({
    success: true,
    message: `Room ${room.roomNumber} created successfully with ${room.beds.length} beds.`,
    data: room
  });
});

// @desc    Add a new bed to an existing room
// @route   POST /api/rooms/:id/beds
// @access  Protected (Admin only)
export const addBedToRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) {
    return res.status(404).json({
      success: false,
      message: 'Room not found'
    });
  }

  const { bedNumber } = req.body;
  const nextChar = String.fromCharCode(65 + room.beds.length);
  const cleanBed = bedNumber && bedNumber.toString().trim()
    ? bedNumber.toString().trim()
    : `${room.roomNumber}-${nextChar}`;

  if (room.beds.some((b) => b.bedNumber.toUpperCase() === cleanBed.toUpperCase())) {
    return res.status(400).json({
      success: false,
      message: `Bed ${cleanBed} already exists in Room ${room.roomNumber}`
    });
  }

  room.beds.push({
    bedNumber: cleanBed,
    status: 'available',
    residentId: null
  });

  room.capacity = room.beds.length;
  room.markModified('beds');
  await room.save();

  await logAudit(req, {
    action: 'BED_CREATED',
    entityType: 'Room',
    entityId: room._id,
    details: {
      roomNumber: room.roomNumber,
      bedNumber: cleanBed
    }
  });

  return res.status(201).json({
    success: true,
    message: `Bed ${cleanBed} successfully added to Room ${room.roomNumber}. Total capacity is now ${room.capacity}.`,
    data: room
  });
});

// @desc    Delete a bed from a room
// @route   DELETE /api/rooms/:id/beds/:bedNumber
// @access  Protected (Admin only)
export const deleteBedFromRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) {
    return res.status(404).json({
      success: false,
      message: 'Room not found'
    });
  }

  const targetBed = room.beds.find((b) => b.bedNumber.toUpperCase() === req.params.bedNumber.toUpperCase());
  if (!targetBed) {
    return res.status(404).json({
      success: false,
      message: `Bed ${req.params.bedNumber} not found in Room ${room.roomNumber}`
    });
  }

  if (targetBed.status === 'occupied') {
    return res.status(400).json({
      success: false,
      message: `Cannot delete Bed ${req.params.bedNumber}: it is currently occupied.`
    });
  }

  room.beds = room.beds.filter((b) => b.bedNumber.toUpperCase() !== req.params.bedNumber.toUpperCase());
  room.capacity = Math.max(1, room.beds.length);
  room.markModified('beds');
  await room.save();

  await logAudit(req, {
    action: 'BED_DELETED',
    entityType: 'Room',
    entityId: room._id,
    details: {
      roomNumber: room.roomNumber,
      bedNumber: req.params.bedNumber
    }
  });

  return res.status(200).json({
    success: true,
    message: `Bed ${req.params.bedNumber} removed from Room ${room.roomNumber}.`,
    data: room
  });
});

// @desc    Update a bed in a room (rename or update status)
// @route   PUT /api/rooms/:id/beds/:bedNumber
// @access  Protected (Admin only)
export const updateBedInRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) {
    return res.status(404).json({
      success: false,
      message: 'Room not found'
    });
  }

  const currentBedNumber = req.params.bedNumber;
  const targetBedIndex = (room.beds || []).findIndex(
    (b) => b.bedNumber.toUpperCase() === currentBedNumber.toUpperCase()
  );

  if (targetBedIndex === -1) {
    return res.status(404).json({
      success: false,
      message: `Bed ${currentBedNumber} not found in Room ${room.roomNumber}`
    });
  }

  const { newBedNumber, status } = req.body;

  if (newBedNumber && newBedNumber.trim() && newBedNumber.trim().toUpperCase() !== currentBedNumber.toUpperCase()) {
    const cleanNew = newBedNumber.trim();
    if (room.beds.some((b) => b.bedNumber.toUpperCase() === cleanNew.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: `Bed ${cleanNew} already exists in Room ${room.roomNumber}`
      });
    }

    const oldBedNum = room.beds[targetBedIndex].bedNumber;
    room.beds[targetBedIndex].bedNumber = cleanNew;

    // Synchronize resident bedNumber if resident is occupying this bed
    await Resident.updateMany(
      { roomId: room._id, bedNumber: oldBedNum },
      { bedNumber: cleanNew }
    );
  }

  if (status && ['available', 'maintenance'].includes(status)) {
    if (room.beds[targetBedIndex].status === 'occupied') {
      return res.status(400).json({
        success: false,
        message: `Cannot change status of Bed ${room.beds[targetBedIndex].bedNumber} because it is currently occupied.`
      });
    }
    room.beds[targetBedIndex].status = status;
  }

  room.markModified('beds');
  await room.save();

  await logAudit(req, {
    action: 'BED_UPDATED',
    entityType: 'Room',
    entityId: room._id,
    details: {
      roomNumber: room.roomNumber,
      bedNumber: currentBedNumber,
      newBedNumber: newBedNumber || currentBedNumber,
      status: room.beds[targetBedIndex].status
    }
  });

  return res.status(200).json({
    success: true,
    message: `Bed updated successfully in Room ${room.roomNumber}.`,
    data: room
  });
});

// @desc    Update room details (strictly whitelisted, prevents capacity drop below occupancy)
// @route   PUT /api/rooms/:id
// @access  Protected (Admin only)
export const updateRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) {
    return res.status(404).json({
      success: false,
      message: 'Room not found'
    });
  }

  const { roomNumber, floor, type, capacity, rentPerBed, amenities, status, description, images } = req.body;

  // Uniqueness check if roomNumber changed
  if (roomNumber !== undefined && roomNumber.trim() !== room.roomNumber) {
    const existing = await Room.findOne({
      roomNumber: roomNumber.trim(),
      _id: { $ne: room._id }
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Room number ${roomNumber} is already in use`
      });
    }
    const oldPrefix = room.roomNumber;
    room.roomNumber = roomNumber.trim();
    // Rename bed prefixes if room number changed
    if (room.beds && room.beds.length > 0) {
      room.beds.forEach((bed) => {
        if (bed.bedNumber.startsWith(oldPrefix)) {
          bed.bedNumber = bed.bedNumber.replace(oldPrefix, room.roomNumber);
        }
      });
    }
  }

  const currentOccupiedCount = (room.beds || []).filter((b) => b.status === 'occupied').length;

  // Safety constraint: Cannot place into maintenance if occupied
  if (status === 'maintenance' && currentOccupiedCount > 0) {
    return res.status(400).json({
      success: false,
      message: `Cannot place Room ${room.roomNumber} under maintenance while it has ${currentOccupiedCount} active occupant(s)`
    });
  }

  // Safety constraint: Cannot cut capacity below current active occupancy
  if (capacity !== undefined) {
    const newCap = Number(capacity);
    if (newCap < currentOccupiedCount) {
      return res.status(400).json({
        success: false,
        message: `Cannot reduce room capacity to ${newCap}. Room currently has ${currentOccupiedCount} active occupant(s).`
      });
    }

    if (newCap > room.beds.length) {
      // Add additional available beds
      const diff = newCap - room.beds.length;
      for (let i = 0; i < diff; i++) {
        const nextIndex = room.beds.length + 1;
        room.beds.push({
          bedNumber: `${room.roomNumber}-${String.fromCharCode(64 + nextIndex)}`,
          status: 'available',
          residentId: null
        });
      }
    } else if (newCap < room.beds.length) {
      // Safely trim only available beds from end
      let toRemove = room.beds.length - newCap;
      for (let i = room.beds.length - 1; i >= 0 && toRemove > 0; i--) {
        if (room.beds[i].status !== 'occupied') {
          room.beds.splice(i, 1);
          toRemove--;
        }
      }
    }
    room.capacity = newCap;
  }

  // Whitelisted updates
  if (floor !== undefined) room.floor = Number(floor);
  if (type !== undefined) room.type = type;
  if (rentPerBed !== undefined) room.rentPerBed = Number(rentPerBed);
  if (amenities !== undefined) room.amenities = amenities;
  if (description !== undefined) room.description = description.trim();
  if (images !== undefined) room.images = images;
  if (status !== undefined) room.status = status;

  await room.save();

  await logAudit(req, {
    action: 'ROOM_UPDATED',
    entityType: 'Room',
    entityId: room._id,
    details: {
      roomNumber: room.roomNumber,
      capacity: room.capacity,
      status: room.status
    }
  });

  return res.status(200).json({
    success: true,
    message: 'Room updated successfully',
    data: room
  });
});

// @desc    Delete a room
// @route   DELETE /api/rooms/:id
// @access  Protected (Admin only)
export const deleteRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) {
    return res.status(404).json({
      success: false,
      message: 'Room not found'
    });
  }

  const occupiedCount = (room.beds || []).filter((b) => b.status === 'occupied').length;
  if (occupiedCount > 0) {
    return res.status(400).json({
      success: false,
      message: `Cannot delete room. It has ${occupiedCount} active occupant(s). Reassign or check out residents first.`
    });
  }

  await Room.findByIdAndDelete(req.params.id);

  await logAudit(req, {
    action: 'ROOM_DELETED',
    entityType: 'Room',
    entityId: room._id,
    details: {
      roomNumber: room.roomNumber
    }
  });

  return res.status(200).json({
    success: true,
    message: 'Room deleted successfully'
  });
});

// @desc    Assign resident to room & explicit bed
// @route   POST /api/rooms/:id/assign
// @access  Protected (Admin only)
export const assignResident = asyncHandler(async (req, res) => {
  const { residentId, bedNumber } = req.body;

  const room = await Room.findById(req.params.id);
  if (!room) {
    return res.status(404).json({
      success: false,
      message: 'Room not found'
    });
  }

  if (room.status === 'maintenance') {
    return res.status(400).json({
      success: false,
      message: `Cannot assign resident to Room ${room.roomNumber}: room is currently under maintenance`
    });
  }

  const resident = await Resident.findById(residentId);
  if (!resident) {
    return res.status(404).json({
      success: false,
      message: 'Resident not found'
    });
  }

  if (!bedNumber) {
    return res.status(400).json({
      success: false,
      message: 'A specific bedNumber is required for assignment'
    });
  }

  const cleanBed = bedNumber.toString().trim();
  const targetBed = room.beds.find((b) => b.bedNumber === cleanBed);

  if (!targetBed) {
    return res.status(400).json({
      success: false,
      message: `Bed ${cleanBed} does not exist in Room ${room.roomNumber}`
    });
  }

  if (targetBed.status !== 'available' && targetBed.residentId?.toString() !== resident._id.toString()) {
    return res.status(400).json({
      success: false,
      message: `Bed ${cleanBed} in Room ${room.roomNumber} is already occupied. Cannot double-allocate.`
    });
  }

  // Free previous bed in old room if resident was in another room
  if (resident.roomId && resident.roomId.toString() !== room._id.toString()) {
    const oldRoom = await Room.findById(resident.roomId);
    if (oldRoom && oldRoom.beds) {
      const oldBed = oldRoom.beds.find(
        (b) =>
          b.bedNumber === resident.bedNumber ||
          (b.residentId && b.residentId.toString() === resident._id.toString())
      );
      if (oldBed) {
        oldBed.status = 'available';
        oldBed.residentId = null;
        oldRoom.markModified('beds');
        await oldRoom.save();
      }
    }
  }

  // Allocate target bed
  targetBed.status = 'occupied';
  targetBed.residentId = resident._id;
  room.markModified('beds');
  await room.save();

  // Update resident
  resident.roomId = room._id;
  resident.bedNumber = cleanBed;
  resident.status = 'active';
  if (!resident.checkInDate) {
    resident.checkInDate = new Date();
  }
  await resident.save();

  await logAudit(req, {
    action: 'BED_ASSIGNED',
    entityType: 'Room',
    entityId: room._id,
    details: {
      residentId: resident._id,
      residentName: resident.name,
      roomNumber: room.roomNumber,
      bedNumber: cleanBed
    }
  });

  return res.status(200).json({
    success: true,
    message: `Resident ${resident.name} assigned to Room ${room.roomNumber}, Bed ${cleanBed} successfully`,
    data: {
      room,
      resident
    }
  });
});

// @desc    Unassign resident from room & bed (sets resident status back to pending)
// @route   POST /api/rooms/:id/unassign
// @access  Protected (Admin only)
export const unassignResident = asyncHandler(async (req, res) => {
  const { residentId } = req.body;

  const room = await Room.findById(req.params.id);
  if (!room) {
    return res.status(404).json({
      success: false,
      message: 'Room not found'
    });
  }

  const resident = await Resident.findById(residentId);
  if (!resident) {
    return res.status(404).json({
      success: false,
      message: 'Resident not found'
    });
  }

  // Free bed in room
  if (room.beds) {
    const bed = room.beds.find(
      (b) =>
        b.bedNumber === resident.bedNumber ||
        (b.residentId && b.residentId.toString() === resident._id.toString())
    );
    if (bed) {
      bed.status = 'available';
      bed.residentId = null;
      room.markModified('beds');
      await room.save();
    }
  }

  // Unassigned resident reverts to pending status
  resident.roomId = null;
  resident.bedNumber = null;
  resident.status = 'pending';
  await resident.save();

  await logAudit(req, {
    action: 'BED_UNASSIGNED',
    entityType: 'Room',
    entityId: room._id,
    details: {
      residentId: resident._id,
      residentName: resident.name,
      roomNumber: room.roomNumber
    }
  });

  return res.status(200).json({
    success: true,
    message: `Resident ${resident.name} unassigned from Room ${room.roomNumber} successfully`,
    data: {
      room,
      resident
    }
  });
});

// @desc    Move resident from one room/bed to another
// @route   POST /api/rooms/move
// @access  Protected (Admin only)
export const moveResident = asyncHandler(async (req, res) => {
  const { residentId, toRoomId, toBedNumber } = req.body;

  const resident = await Resident.findById(residentId);
  if (!resident) {
    return res.status(404).json({
      success: false,
      message: 'Resident not found'
    });
  }

  const toRoom = await Room.findById(toRoomId);
  if (!toRoom) {
    return res.status(404).json({
      success: false,
      message: 'Destination room not found'
    });
  }

  if (toRoom.status === 'maintenance') {
    return res.status(400).json({
      success: false,
      message: `Cannot move resident to Room ${toRoom.roomNumber}: room is currently under maintenance`
    });
  }

  const cleanBed = toBedNumber ? toBedNumber.toString().trim() : null;
  if (!cleanBed) {
    return res.status(400).json({
      success: false,
      message: 'A target bedNumber is required to complete the move'
    });
  }

  const targetBed = toRoom.beds.find((b) => b.bedNumber === cleanBed);
  if (!targetBed) {
    return res.status(400).json({
      success: false,
      message: `Bed ${cleanBed} does not exist in destination Room ${toRoom.roomNumber}`
    });
  }

  if (targetBed.status !== 'available' && targetBed.residentId?.toString() !== resident._id.toString()) {
    return res.status(400).json({
      success: false,
      message: `Bed ${cleanBed} in destination Room ${toRoom.roomNumber} is already occupied`
    });
  }

  let fromRoomNumber = null;
  let fromBedNumber = resident.bedNumber;

  // Free bed in previous room if resident had one
  if (resident.roomId) {
    const fromRoom = await Room.findById(resident.roomId);
    if (fromRoom && fromRoom.beds) {
      fromRoomNumber = fromRoom.roomNumber;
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
  }

  // Occupy target bed in destination room
  targetBed.status = 'occupied';
  targetBed.residentId = resident._id;
  toRoom.markModified('beds');
  await toRoom.save();

  // Update resident
  resident.roomId = toRoom._id;
  resident.bedNumber = cleanBed;
  resident.status = 'active';
  await resident.save();

  await logAudit(req, {
    action: 'BED_MOVED',
    entityType: 'Room',
    entityId: toRoom._id,
    details: {
      residentId: resident._id,
      residentName: resident.name,
      fromRoom: fromRoomNumber,
      fromBed: fromBedNumber,
      toRoom: toRoom.roomNumber,
      toBed: cleanBed
    }
  });

  return res.status(200).json({
    success: true,
    message: `Resident ${resident.name} moved to Room ${toRoom.roomNumber}, Bed ${cleanBed} successfully`,
    data: {
      resident,
      room: toRoom
    }
  });
});

export default {
  getRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
  assignResident,
  unassignResident,
  moveResident
};
