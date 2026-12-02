import User from '../models/User.js';
import Room from '../models/Room.js';
import Resident from '../models/Resident.js';
import Payment from '../models/Payment.js';
import Complaint from '../models/Complaint.js';
import Visitor from '../models/Visitor.js';
import Notice from '../models/Notice.js';
import MessMenu from '../models/MessMenu.js';
import MessSubscription from '../models/MessSubscription.js';
import AuditLog from '../models/AuditLog.js';
import RoomTransfer from '../models/RoomTransfer.js';

// @desc    Get Admin Dashboard summary metrics
// @route   GET /api/dashboard/admin
// @access  Protected (Admin only)
export const getAdminDashboard = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][today.getDay()];

    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
      totalResidents,
      totalRooms,
      occupiedBeds,
      availableRooms,
      openComplaints,
      todayVisitorsCount,
      totalStaff,
      recentComplaints,
      recentPayments,
      notices,
      roomsCapacityAgg,
      complaintsStatusAgg,
      rentCollectedAgg,
      todayVisitorsList,
      dateMenu,
      dayMenu,
      pendingGuestApprovals,
      pendingRoomTransfersList
    ] = await Promise.all([
      Resident.countDocuments({ status: 'active' }),
      Room.countDocuments(),
      Resident.countDocuments({ status: 'active', roomId: { $ne: null } }),
      Room.countDocuments({ status: 'available' }),
      Complaint.countDocuments({ status: { $in: ['pending', 'inProgress'] } }),
      Visitor.countDocuments({ entryTime: { $gte: today } }),
      User.countDocuments({ role: 'staff', isActive: true }),
      Complaint.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('residentId', 'name roomId bedNumber')
        .populate('assignedTo', 'name role'),
      Payment.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate({
          path: 'residentId',
          select: 'name email phone roomId bedNumber',
          populate: { path: 'roomId', select: 'roomNumber floor type rentPerBed' }
        })
        .populate('userId', 'name email'),
      Notice.find({ isPublished: true })
        .sort({ isImportant: -1, publishedAt: -1 })
        .limit(10)
        .populate('visitorId')
        .populate('createdBy', 'name email role'),
      Room.aggregate([
        { $group: { _id: null, totalCapacity: { $sum: '$capacity' } } }
      ]),
      Complaint.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Payment.aggregate([
        {
          $match: {
            status: 'paid',
            paidDate: { $gte: startOfMonth }
          }
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Visitor.find({ entryTime: { $gte: today } })
        .sort({ entryTime: -1 })
        .limit(6)
        .populate('residentId', 'name roomId bedNumber'),
      MessMenu.findOne({ date: { $gte: startOfDay, $lte: endOfDay } }),
      MessMenu.findOne({ dayOfWeek: dayName }),
      Visitor.find({ approvalStatus: 'pending' })
        .sort({ createdAt: -1 })
        .populate('residentId', 'name roomId bedNumber')
        .populate('residentUserId', 'name email phone'),
      RoomTransfer.find({ status: 'pending' })
        .sort({ createdAt: -1 })
        .populate('residentId', 'name phone email photoUrl')
        .populate('userId', 'name email phone')
        .populate('fromRoomId', 'roomNumber floor type rentPerBed beds')
        .populate('toRoomId', 'roomNumber floor type rentPerBed beds')
    ]);

    const todayMenu = dateMenu || dayMenu || null;

    const totalCapacity = roomsCapacityAgg.length > 0 ? roomsCapacityAgg[0].totalCapacity : 0;
    const availableBeds = Math.max(0, totalCapacity - occupiedBeds);
    const totalRentCollectedThisMonth = rentCollectedAgg.length > 0 ? rentCollectedAgg[0].total : 0;

    const complaintsByStatus = {
      pending: 0,
      inProgress: 0,
      resolved: 0
    };
    complaintsStatusAgg.forEach((item) => {
      if (item._id && complaintsByStatus[item._id] !== undefined) {
        complaintsByStatus[item._id] = item.count;
      }
    });

    // Sum of pending/overdue payments
    const pendingDuesAgg = await Payment.aggregate([
      { $match: { status: { $in: ['pending', 'overdue'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const pendingDues = pendingDuesAgg.length > 0 ? pendingDuesAgg[0].total : 0;

    const formattedNotices = notices.map((n) => {
      const obj = n.toObject ? n.toObject() : n;
      obj.description = obj.content;
      obj.isRead = Array.isArray(obj.readBy) && obj.readBy.some((uid) => uid.toString() === req.user._id.toString());
      return obj;
    });
    const unreadNoticesCount = formattedNotices.filter((n) => !n.isRead).length;

    const pendingRoomTransfers = (pendingRoomTransfersList || []).map((t) => {
      const tObj = t.toObject ? t.toObject() : t;
      if (tObj.toRoomId && Array.isArray(tObj.toRoomId.beds)) {
        const targetBed = tObj.toRoomId.beds.find((b) => b.bedNumber === tObj.toBedNumber);
        tObj.isTargetBedAvailable = Boolean(targetBed && targetBed.status === 'available');
        tObj.targetBedCurrentStatus = targetBed ? targetBed.status : 'not_found';
      } else {
        tObj.isTargetBedAvailable = false;
        tObj.targetBedCurrentStatus = 'unknown';
      }
      return tObj;
    });

    return res.status(200).json({
      success: true,
      data: {
        totalResidents,
        totalRooms,
        totalBeds: totalCapacity,
        occupiedBeds,
        availableBeds,
        availableRooms,
        totalRentCollectedThisMonth,
        totalRentCollected: totalRentCollectedThisMonth,
        pendingDues,
        openComplaints,
        complaintsByStatus,
        todayVisitors: todayVisitorsCount,
        todayVisitorsList,
        pendingGuestApprovals,
        pendingGuestApprovalsCount: pendingGuestApprovals.length,
        pendingRoomTransfers,
        pendingRoomTransfersCount: pendingRoomTransfers.length,
        totalStaff,
        recentComplaints,
        recentPayments,
        notices: formattedNotices,
        unreadNoticesCount,
        todayMenu
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error loading admin dashboard'
    });
  }
};

// @desc    Get Resident Dashboard details
// @route   GET /api/dashboard/resident
// @access  Protected (Resident only)
export const getResidentDashboard = async (req, res) => {
  try {
    const resident = await Resident.findOne({ userId: req.user._id }).populate(
      'roomId'
    );

    const today = new Date();
    const startOfDay = new Date(today);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const days = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday'
    ];
    const dayName = days[today.getDay()];

    const [
      pendingDuesAgg,
      myComplaints,
      myVisitors,
      latestNotices,
      dateMenu,
      dayMenu,
      mySubscription,
      latestRoomTransfer,
      myPayments
    ] = await Promise.all([
      resident
        ? Payment.aggregate([
            {
              $match: {
                residentId: resident._id,
                status: { $in: ['pending', 'overdue'] }
              }
            },
            { $group: { _id: null, total: { $sum: '$amount' } } }
          ])
        : Promise.resolve([]),
      Complaint.find({
        userId: req.user._id
      }).sort({ createdAt: -1 }).limit(6),
      Visitor.find({
        residentUserId: req.user._id
      }).sort({ entryTime: -1 }).limit(6),
      Notice.find({ isPublished: true })
        .sort({ isImportant: -1, publishedAt: -1 })
        .limit(4),
      MessMenu.findOne({ date: { $gte: startOfDay, $lte: endOfDay } }),
      MessMenu.findOne({ dayOfWeek: dayName }),
      resident
        ? MessSubscription.findOne({ residentId: resident._id, status: 'active' })
        : Promise.resolve(null),
      resident
        ? RoomTransfer.findOne({ residentId: resident._id })
            .sort({ createdAt: -1 })
            .populate('fromRoomId', 'roomNumber floor type rentPerBed')
            .populate('toRoomId', 'roomNumber floor type rentPerBed')
        : Promise.resolve(null),
      Payment.find({
        $or: [
          ...(resident ? [{ residentId: resident._id }] : []),
          { userId: req.user._id }
        ]
      })
        .populate('residentId', 'name roomId bedNumber')
        .sort({ dueDate: -1, createdAt: -1 })
        .limit(20)
        .lean()
    ]);

    const pendingDues = pendingDuesAgg.length > 0 ? pendingDuesAgg[0].total : 0;
    const todayMenu = dateMenu || dayMenu || null;
    const isPending = !resident || resident.status === 'pending' || !resident.roomId;

    const formattedLatestNotices = latestNotices.map((n) => {
      const obj = n.toObject ? n.toObject() : n;
      obj.description = obj.content;
      obj.isRead = Array.isArray(obj.readBy) && obj.readBy.some((uid) => uid.toString() === req.user._id.toString());
      return obj;
    });
    const unreadNoticesCount = formattedLatestNotices.filter((n) => !n.isRead).length;

    return res.status(200).json({
      success: true,
      data: {
        isPending: Boolean(isPending),
        profileSummary: {
          name: req.user.name,
          email: req.user.email,
          phone: resident ? resident.phone : req.user.phone,
          address: resident ? resident.address : req.user.address,
          emergencyContact: resident ? resident.emergencyContact : null,
          photoUrl: resident?.photoUrl || req.user.profilePhoto || '',
          checkInDate: resident?.checkInDate || null,
          status: resident?.status || 'pending'
        },
        myRoom: resident?.roomId || null,
        allocatedRoom: resident?.roomId || null,
        myBed: resident?.bedNumber || null,
        allocatedBed: resident?.bedNumber || null,
        checkInDate: resident?.checkInDate || null,
        currentMonthRent: resident?.roomId?.rentPerBed || 0,
        pendingDues,
        myComplaints,
        recentComplaints: myComplaints,
        myVisitors,
        recentVisitors: myVisitors,
        latestNotices: formattedLatestNotices,
        unreadNoticesCount,
        todayMenu,
        mySubscription,
        messSubscriptionStatus: mySubscription ? mySubscription.status : 'None',
        myRoomTransfer: latestRoomTransfer || null,
        myPayments: myPayments || []
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error loading resident dashboard'
    });
  }
};

// @desc    Get Staff Dashboard metrics & assignments
// @route   GET /api/dashboard/staff
// @access  Protected (Staff only)
export const getStaffDashboard = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const days = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday'
    ];
    const dayName = days[today.getDay()];

    const [
      assignedComplaints,
      resolvedToday,
      statusAgg,
      todayVisitors,
      latestNotices,
      dateMenu,
      dayMenu
    ] = await Promise.all([
      Complaint.find({
        assignedTo: req.user._id,
        status: { $in: ['pending', 'inProgress'] }
      })
        .populate('residentId', 'name phone roomId bedNumber')
        .sort({ priority: 1, createdAt: -1 }),
      Complaint.countDocuments({
        assignedTo: req.user._id,
        status: 'resolved',
        resolvedAt: { $gte: today }
      }),
      Complaint.aggregate([
        { $match: { assignedTo: req.user._id } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Visitor.find({ entryTime: { $gte: today } })
        .populate('residentId', 'name roomId bedNumber')
        .sort({ entryTime: -1 })
        .limit(10),
      Notice.find({ isPublished: true })
        .sort({ isImportant: -1, publishedAt: -1 })
        .limit(4),
      MessMenu.findOne({ date: { $gte: today, $lte: endOfDay } }),
      MessMenu.findOne({ dayOfWeek: dayName })
    ]);

    const complaintsCountByStatus = {
      pending: 0,
      inProgress: 0,
      resolved: 0
    };
    statusAgg.forEach((item) => {
      if (item._id && complaintsCountByStatus[item._id] !== undefined) {
        complaintsCountByStatus[item._id] = item.count;
      }
    });

    const todayMenu = dateMenu || dayMenu || null;

    const formattedLatestNotices = latestNotices.map((n) => {
      const obj = n.toObject ? n.toObject() : n;
      obj.description = obj.content;
      obj.isRead = Array.isArray(obj.readBy) && obj.readBy.some((uid) => uid.toString() === req.user._id.toString());
      return obj;
    });
    const unreadNoticesCount = formattedLatestNotices.filter((n) => !n.isRead).length;

    return res.status(200).json({
      success: true,
      data: {
        assignedComplaints,
        todayTasks: assignedComplaints,
        resolvedToday,
        complaintsCountByStatus,
        todayVisitors,
        todayVisitorsList: todayVisitors,
        latestNotices: formattedLatestNotices,
        unreadNoticesCount,
        todayMenu,
        messDuty: req.user.messDuty || false
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error loading staff dashboard'
    });
  }
};

// @desc    Get audit logs (who/what/when)
// @route   GET /api/dashboard/audit-logs
// @access  Protected (Admin only)
export const getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50, action, entityType } = req.query;
    const query = {};
    if (action) query.action = action;
    if (entityType) query.entityType = entityType;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, parseInt(limit, 10));
    const skip = (pageNum - 1) * limitNum;

    const total = await AuditLog.countDocuments(query);
    const logs = await AuditLog.find(query)
      .populate('performedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      data: logs
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Error fetching audit logs'
    });
  }
};

// @desc    Delete a single audit log
// @route   DELETE /api/dashboard/audit-logs/:id
// @access  Protected (Admin only)
export const deleteAuditLog = async (req, res) => {
  try {
    const { id } = req.params;
    const log = await AuditLog.findById(id);
    if (!log) {
      return res.status(404).json({
        success: false,
        message: 'Audit log not found'
      });
    }

    await AuditLog.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Audit log deleted successfully'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Error deleting audit log'
    });
  }
};

// @desc    Clear / Delete all audit logs
// @route   DELETE /api/dashboard/audit-logs
// @access  Protected (Admin only)
export const clearAuditLogs = async (req, res) => {
  try {
    const result = await AuditLog.deleteMany({});

    return res.status(200).json({
      success: true,
      message: `Audit trail cleared successfully (${result.deletedCount} logs removed)`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Error clearing audit trail'
    });
  }
};

// @desc    Export reports as CSV (dues, occupancy, complaints)
// @route   GET /api/dashboard/reports/:type/csv
// @access  Protected (Admin only)
export const exportReportCSV = async (req, res) => {
  try {
    const { type } = req.params;

    if (type === 'dues') {
      const unpaid = await Payment.find({ status: { $in: ['pending', 'overdue'] } })
        .populate('residentId', 'name email phone roomId bedNumber')
        .sort({ dueDate: 1 });

      const headers = ['Resident Name', 'Email', 'Phone', 'Room/Bed', 'Amount', 'Type', 'Month', 'Due Date', 'Status'];
      const rows = unpaid.map((p) => [
        `"${p.residentId?.name || 'N/A'}"`,
        `"${p.residentId?.email || 'N/A'}"`,
        `"${p.residentId?.phone || 'N/A'}"`,
        `"${p.residentId?.bedNumber || 'N/A'}"`,
        p.amount,
        `"${p.type}"`,
        `"${p.month}"`,
        `"${p.dueDate ? p.dueDate.toISOString().split('T')[0] : ''}"`,
        `"${p.status}"`
      ]);

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=dues-report-${new Date().toISOString().split('T')[0]}.csv`);
      return res.status(200).send(csvContent);
    }

    if (type === 'occupancy') {
      const rooms = await Room.find().sort({ floor: 1, roomNumber: 1 });
      const residents = await Resident.find({ status: 'active', roomId: { $ne: null } });

      const roomResMap = {};
      residents.forEach((r) => {
        const id = r.roomId.toString();
        if (!roomResMap[id]) roomResMap[id] = [];
        roomResMap[id].push(`${r.name} (${r.bedNumber || 'Bed'})`);
      });

      const headers = ['Room Number', 'Floor', 'Type', 'Capacity', 'Occupied Beds', 'Available Beds', 'Status', 'Rent Per Bed', 'Active Residents'];
      const rows = rooms.map((room) => {
        const occBeds = (room.beds || []).filter((b) => b.status === 'occupied').length;
        const availBeds = Math.max(0, room.capacity - occBeds);
        const resList = roomResMap[room._id.toString()] || [];
        return [
          `"${room.roomNumber}"`,
          room.floor,
          `"${room.type}"`,
          room.capacity,
          occBeds,
          availBeds,
          `"${room.status}"`,
          room.rentPerBed,
          `"${resList.join('; ')}"`
        ];
      });

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=occupancy-report-${new Date().toISOString().split('T')[0]}.csv`);
      return res.status(200).send(csvContent);
    }

    if (type === 'complaints') {
      const complaints = await Complaint.find()
        .populate('residentId', 'name phone roomId bedNumber')
        .populate('assignedTo', 'name role')
        .sort({ createdAt: -1 });

      const headers = ['Title', 'Category', 'Priority', 'Status', 'Resident Name', 'Assigned Staff', 'Created At', 'Resolved At', 'Remarks'];
      const rows = complaints.map((c) => [
        `"${(c.title || '').replace(/"/g, '""')}"`,
        `"${c.category}"`,
        `"${c.priority}"`,
        `"${c.status}"`,
        `"${c.residentId?.name || 'N/A'}"`,
        `"${c.assignedTo?.name || 'Unassigned'}"`,
        `"${c.createdAt ? c.createdAt.toISOString().split('T')[0] : ''}"`,
        `"${c.resolvedAt ? c.resolvedAt.toISOString().split('T')[0] : ''}"`,
        `"${(c.adminNotes || '').replace(/"/g, '""')}"`
      ]);

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=complaints-report-${new Date().toISOString().split('T')[0]}.csv`);
      return res.status(200).send(csvContent);
    }

    return res.status(400).json({
      success: false,
      message: "Invalid report type. Supported types: 'dues', 'occupancy', 'complaints'"
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Error exporting CSV report'
    });
  }
};

export default {
  getAdminDashboard,
  getResidentDashboard,
  getStaffDashboard,
  getAuditLogs,
  exportReportCSV
};
