import Complaint from '../models/Complaint.js';
import Resident from '../models/Resident.js';
import User from '../models/User.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    Get all complaints with filters
// @route   GET /api/complaints
// @access  Protected
export const getComplaints = asyncHandler(async (req, res) => {
  const {
    status,
    category,
    priority,
    assignedTo,
    page = 1,
    limit = 20
  } = req.query;

  const query = {};

  // Resident only sees own complaints
  if (req.user.role === 'resident') {
    query.userId = req.user._id;
  } else if (req.user.role === 'staff') {
    // Staff CANNOT see complaints assigned to other staff
    query.assignedTo = req.user._id;
  } else if (assignedTo) {
    query.assignedTo = assignedTo;
  }

  if (status) {
    const normalizedStatus = status === 'in-progress' ? 'inProgress' : status;
    query.status = normalizedStatus;
  }
  if (category) query.category = category.toLowerCase();
  if (priority) query.priority = priority;

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, parseInt(limit, 10));
  const skip = (pageNum - 1) * limitNum;

  const total = await Complaint.countDocuments(query);
  const complaints = await Complaint.find(query)
    .populate('residentId', 'name phone roomId bedNumber')
    .populate('userId', 'name email phone')
    .populate('assignedTo', 'name email phone role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  return res.status(200).json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum) || 1,
    count: complaints.length,
    data: complaints
  });
});

// @desc    Get single complaint by ID
// @route   GET /api/complaints/:id
// @access  Protected
export const getComplaintById = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id)
    .populate('residentId', 'name phone roomId bedNumber')
    .populate('userId', 'name email phone')
    .populate('assignedTo', 'name email phone role');

  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found'
    });
  }

  const complaintUserId = complaint.userId?._id || complaint.userId;
  if (
    req.user.role === 'resident' &&
    complaintUserId &&
    complaintUserId.toString() !== req.user._id.toString()
  ) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Cannot view another resident complaint'
    });
  }

  if (
    req.user.role === 'staff' &&
    (!complaint.assignedTo || complaint.assignedTo._id.toString() !== req.user._id.toString())
  ) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Staff can only view complaints assigned to them'
    });
  }

  return res.status(200).json({
    success: true,
    data: complaint
  });
});

// @desc    Create a new complaint
// @route   POST /api/complaints
// @access  Protected (Resident/Admin)
export const createComplaint = asyncHandler(async (req, res) => {
  const { category, title, description, priority, residentId } = req.body;

  let targetResidentId;
  let targetUserId;

  if (req.user.role === 'resident') {
    const resident = await Resident.findOne({ userId: req.user._id });
    if (!resident) {
      return res.status(400).json({
        success: false,
        message: 'Active resident profile required to register a complaint'
      });
    }
    targetResidentId = resident._id;
    targetUserId = req.user._id;
  } else {
    // Admin filing on behalf of a resident
    if (!residentId) {
      return res.status(400).json({
        success: false,
        message: 'Resident ID is required when filing on behalf of resident'
      });
    }
    const resident = await Resident.findById(residentId);
    if (!resident) {
      return res.status(404).json({
        success: false,
        message: 'Specified resident not found'
      });
    }
    targetResidentId = resident._id;
    targetUserId = resident.userId;
  }

  const complaint = await Complaint.create({
    residentId: targetResidentId,
    userId: targetUserId,
    category,
    title: title.trim(),
    description: description.trim(),
    priority: priority || 'medium',
    status: 'pending'
  });

  const populated = await Complaint.findById(complaint._id)
    .populate('residentId', 'name phone roomId bedNumber')
    .populate('userId', 'name email phone');

  return res.status(201).json({
    success: true,
    message: 'Complaint submitted successfully',
    data: populated
  });
});

// @desc    Update complaint status & notes (Enforces role permissions & state machine)
// @route   PUT /api/complaints/:id
// @access  Protected (Admin/Staff/Resident)
export const updateComplaint = asyncHandler(async (req, res) => {
  const { status, assignedTo, adminNotes, priority } = req.body;

  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found'
    });
  }

  // 1. Resident rules
  if (req.user.role === 'resident') {
    if (complaint.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Cannot update another resident complaint'
      });
    }

    if (status === 'cancelled') {
      if (complaint.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Only pending complaints can be cancelled'
        });
      }
      complaint.status = 'cancelled';
      await complaint.save();
      return res.status(200).json({
        success: true,
        message: 'Complaint cancelled successfully',
        data: complaint
      });
    }

    return res.status(403).json({
      success: false,
      message: 'Residents can only cancel their own pending complaints'
    });
  }

  // 2. Staff rules
  if (req.user.role === 'staff') {
    if (!complaint.assignedTo || complaint.assignedTo.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Staff can only update complaints assigned to them'
      });
    }

    if (assignedTo !== undefined) {
      return res.status(403).json({
        success: false,
        message: 'Staff cannot reassign complaints'
      });
    }

    if (status === 'cancelled') {
      return res.status(403).json({
        success: false,
        message: 'Staff cannot cancel complaints'
      });
    }

    if (status) {
      // Allowed transitions only: pending -> inProgress -> resolved, and resolved -> inProgress
      const allowedTransitions = {
        pending: ['inProgress'],
        inProgress: ['resolved'],
        resolved: ['inProgress']
      };
      const allowed = allowedTransitions[complaint.status] || [];
      if (!allowed.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Staff cannot transition status from '${complaint.status}' to '${status}'`
        });
      }

      if (!adminNotes || !adminNotes.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Remarks are required when updating complaint status'
        });
      }

      complaint.status = status;
      if (status === 'resolved') {
        complaint.resolvedAt = new Date();
      } else {
        complaint.resolvedAt = null;
      }
    }

    if (adminNotes !== undefined) {
      complaint.adminNotes = adminNotes.trim();
    }

    await complaint.save();

    const updated = await Complaint.findById(complaint._id)
      .populate('residentId', 'name phone roomId bedNumber')
      .populate('userId', 'name email phone')
      .populate('assignedTo', 'name email phone role');

    return res.status(200).json({
      success: true,
      message: 'Complaint updated by staff successfully',
      data: updated
    });
  }

  // 3. Admin rules
  if (status) {
    complaint.status = status;
    if (status === 'resolved' && !complaint.resolvedAt) {
      complaint.resolvedAt = new Date();
    }
  }

  if (assignedTo) {
    const staffUser = await User.findById(assignedTo);
    if (!staffUser || staffUser.role !== 'staff') {
      return res.status(400).json({
        success: false,
        message: 'Complaints can only be assigned to a valid staff user'
      });
    }
    complaint.assignedTo = staffUser._id;
  }

  if (priority) complaint.priority = priority;
  if (adminNotes !== undefined) complaint.adminNotes = adminNotes.trim();

  await complaint.save();

  const updatedAdmin = await Complaint.findById(complaint._id)
    .populate('residentId', 'name phone roomId bedNumber')
    .populate('userId', 'name email phone')
    .populate('assignedTo', 'name email phone role');

  return res.status(200).json({
    success: true,
    message: 'Complaint updated by administrator successfully',
    data: updatedAdmin
  });
});

// @desc    Assign complaint to staff (Admin only)
// @route   PUT /api/complaints/:id/assign
// @access  Protected (Admin only)
export const assignComplaint = asyncHandler(async (req, res) => {
  const { assignedTo } = req.body;

  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found'
    });
  }

  const staffUser = await User.findById(assignedTo);
  if (!staffUser || staffUser.role !== 'staff') {
    return res.status(400).json({
      success: false,
      message: 'Target user must be a valid staff member'
    });
  }

  complaint.assignedTo = staffUser._id;
  if (complaint.status === 'pending') {
    complaint.status = 'inProgress';
  }
  await complaint.save();

  const populated = await Complaint.findById(complaint._id)
    .populate('residentId', 'name phone roomId bedNumber')
    .populate('userId', 'name email phone')
    .populate('assignedTo', 'name email phone role');

  return res.status(200).json({
    success: true,
    message: `Complaint assigned to ${staffUser.name} successfully`,
    data: populated
  });
});

// @desc    Get my complaints (Resident)
// @route   GET /api/complaints/my
// @access  Protected (Resident only)
export const getMyComplaints = asyncHandler(async (req, res) => {
  const complaints = await Complaint.find({ userId: req.user._id })
    .populate('assignedTo', 'name role')
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    count: complaints.length,
    data: complaints
  });
});

export default {
  getComplaints,
  getComplaintById,
  createComplaint,
  updateComplaint,
  assignComplaint,
  getMyComplaints
};
