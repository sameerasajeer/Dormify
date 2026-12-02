import MessMenu from '../models/MessMenu.js';
import MessSubscription from '../models/MessSubscription.js';
import FoodFeedback from '../models/FoodFeedback.js';
import Resident from '../models/Resident.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { logAudit } from '../utils/auditLogger.js';

// @desc    Get mess menus by date or week
// @route   GET /api/mess/menu
// @access  Protected
export const getMenus = asyncHandler(async (req, res) => {
  const { date, week } = req.query;
  const query = {};

  if (date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    query.date = { $gte: start, $lte: end };
  } else if (week) {
    // Standard ISO week parse YYYY-WNN
    const parts = week.split('-W');
    if (parts.length === 2) {
      const year = parseInt(parts[0], 10);
      const weekNum = parseInt(parts[1], 10);
      // Jan 4 is always in ISO week 1 per ISO-8601
      const jan4 = new Date(year, 0, 4);
      const dayOfWeek = (jan4.getDay() + 6) % 7; // Monday = 0
      const mondayWeek1 = new Date(jan4);
      mondayWeek1.setDate(jan4.getDate() - dayOfWeek);
      mondayWeek1.setHours(0, 0, 0, 0);

      const targetMonday = new Date(mondayWeek1);
      targetMonday.setDate(mondayWeek1.getDate() + (weekNum - 1) * 7);

      const targetSunday = new Date(targetMonday);
      targetSunday.setDate(targetMonday.getDate() + 6);
      targetSunday.setHours(23, 59, 59, 999);

      query.date = { $gte: targetMonday, $lte: targetSunday };
    }
  }

  const menus = await MessMenu.find(query)
    .populate('createdBy', 'name email')
    .sort({ date: 1, createdAt: 1 });

  return res.status(200).json({
    success: true,
    count: menus.length,
    data: menus
  });
});

// @desc    Get today's mess menu (strictly today's date)
// @route   GET /api/mess/menu/today
// @access  Protected
export const getTodayMenu = asyncHandler(async (req, res) => {
  const today = new Date();
  const startOfDay = new Date(today);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(today);
  endOfDay.setHours(23, 59, 59, 999);

  // Return strictly today's menu
  const menu = await MessMenu.findOne({
    date: { $gte: startOfDay, $lte: endOfDay }
  }).populate('createdBy', 'name');

  return res.status(200).json({
    success: true,
    data: menu || null,
    message: menu ? "Today's menu retrieved successfully" : 'No meal menu scheduled for today'
  });
});

// @desc    Get single mess menu by ID
// @route   GET /api/mess/menu/:id
// @access  Protected
export const getMenuById = asyncHandler(async (req, res) => {
  const menu = await MessMenu.findById(req.params.id).populate(
    'createdBy',
    'name email'
  );

  if (!menu) {
    return res.status(404).json({
      success: false,
      message: 'Mess menu not found'
    });
  }

  return res.status(200).json({
    success: true,
    data: menu
  });
});

// @desc    Create a new mess menu (Enforces date uniqueness and messDuty authorization)
// @route   POST /api/mess/menu
// @access  Protected (Admin / Staff on Mess Duty)
export const createMenu = asyncHandler(async (req, res) => {
  if (req.user.role === 'staff' && !req.user.messDuty) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: You are not assigned to mess duty by the administrator'
    });
  }

  if (req.user.role === 'resident') {
    return res.status(403).json({
      success: false,
      message: 'Residents cannot modify the mess menu'
    });
  }

  const {
    date,
    dayOfWeek,
    breakfast,
    lunch,
    snacks,
    dinner,
    specialNote,
    isVeg
  } = req.body;

  const targetDate = new Date(date);
  const startOfDay = new Date(targetDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(targetDate);
  endOfDay.setHours(23, 59, 59, 999);

  const existingMenu = await MessMenu.findOne({
    date: { $gte: startOfDay, $lte: endOfDay }
  });

  if (existingMenu) {
    return res.status(400).json({
      success: false,
      message: `A mess menu already exists for date ${targetDate.toISOString().split('T')[0]}`
    });
  }

  const menu = await MessMenu.create({
    date: targetDate,
    dateString: targetDate.toISOString().split('T')[0],
    dayOfWeek,
    breakfast: breakfast.trim(),
    lunch: lunch.trim(),
    snacks: snacks ? snacks.trim() : '',
    dinner: dinner.trim(),
    specialNote: specialNote ? specialNote.trim() : '',
    isVeg: Boolean(isVeg),
    createdBy: req.user._id
  });

  const populated = await MessMenu.findById(menu._id).populate(
    'createdBy',
    'name email'
  );

  return res.status(201).json({
    success: true,
    message: 'Mess menu created successfully',
    data: populated
  });
});

// @desc    Update a mess menu (Admin or Staff on Mess Duty)
// @route   PUT /api/mess/menu/:id
// @access  Protected (Admin / Staff on Mess Duty)
export const updateMenu = asyncHandler(async (req, res) => {
  if (req.user.role === 'staff' && !req.user.messDuty) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: You are not assigned to mess duty by the administrator'
    });
  }

  if (req.user.role === 'resident') {
    return res.status(403).json({
      success: false,
      message: 'Residents cannot modify the mess menu'
    });
  }

  const menu = await MessMenu.findById(req.params.id);
  if (!menu) {
    return res.status(404).json({
      success: false,
      message: 'Mess menu not found'
    });
  }

  const {
    breakfast,
    lunch,
    snacks,
    dinner,
    specialNote,
    isVeg,
    breakfastAvailable,
    lunchAvailable,
    snacksAvailable,
    dinnerAvailable
  } = req.body;

  // Whitelisted updates
  if (breakfast !== undefined) menu.breakfast = breakfast.trim();
  if (lunch !== undefined) menu.lunch = lunch.trim();
  if (snacks !== undefined) menu.snacks = snacks.trim();
  if (dinner !== undefined) menu.dinner = dinner.trim();
  if (specialNote !== undefined) menu.specialNote = specialNote.trim();
  if (isVeg !== undefined) menu.isVeg = Boolean(isVeg);
  if (breakfastAvailable !== undefined) menu.breakfastAvailable = Boolean(breakfastAvailable);
  if (lunchAvailable !== undefined) menu.lunchAvailable = Boolean(lunchAvailable);
  if (snacksAvailable !== undefined) menu.snacksAvailable = Boolean(snacksAvailable);
  if (dinnerAvailable !== undefined) menu.dinnerAvailable = Boolean(dinnerAvailable);

  await menu.save();

  const populated = await MessMenu.findById(menu._id).populate('createdBy', 'name email');

  return res.status(200).json({
    success: true,
    message: 'Mess menu updated successfully',
    data: populated
  });
});

// @desc    Delete a scheduled mess menu
// @route   DELETE /api/mess/menu/:id
// @access  Protected (Admin / Staff on Mess Duty)
export const deleteMenu = asyncHandler(async (req, res) => {
  if (req.user.role === 'staff' && !req.user.messDuty) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: You are not assigned to mess duty by the administrator'
    });
  }

  if (req.user.role === 'resident') {
    return res.status(403).json({
      success: false,
      message: 'Residents cannot delete the mess menu'
    });
  }

  const menu = await MessMenu.findById(req.params.id);
  if (!menu) {
    return res.status(404).json({
      success: false,
      message: 'Mess menu not found'
    });
  }

  await MessMenu.findByIdAndDelete(req.params.id);

  await logAudit(req, {
    action: 'MESS_MENU_DELETED',
    entityType: 'Mess',
    entityId: menu._id,
    details: {
      date: menu.date,
      dayOfWeek: menu.dayOfWeek
    }
  });

  return res.status(200).json({
    success: true,
    message: `Scheduled menu for ${menu.dayOfWeek || 'day'} deleted successfully`
  });
});

// @desc    Get mess subscriptions (Admin sees all, Resident sees own, Staff blocked)
// @route   GET /api/mess/subscriptions
// @access  Protected
export const getSubscriptions = asyncHandler(async (req, res) => {
  if (req.user.role === 'staff') {
    return res.status(403).json({
      success: false,
      message: 'Staff members are not authorized to access subscription lists'
    });
  }

  const query = {};
  if (req.user.role === 'resident') {
    query.userId = req.user._id;
  }

  const subscriptions = await MessSubscription.find(query)
    .populate('residentId', 'name phone roomId bedNumber')
    .populate('userId', 'name email phone')
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    count: subscriptions.length,
    data: subscriptions
  });
});

// @desc    Create mess subscription
// @route   POST /api/mess/subscriptions
// @access  Protected (Resident/Admin)
export const createSubscription = asyncHandler(async (req, res) => {
  const { plan, startDate, endDate, monthlyFee, residentId } = req.body;

  let targetResidentId;
  let targetUserId;

  if (req.user.role === 'resident') {
    const resident = await Resident.findOne({ userId: req.user._id });
    if (!resident) {
      return res.status(400).json({
        success: false,
        message: 'Active resident record required to subscribe'
      });
    }
    targetResidentId = resident._id;
    targetUserId = req.user._id;
  } else {
    if (!residentId) {
      return res.status(400).json({
        success: false,
        message: 'Resident ID is required when admin creates subscription'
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

  // Enforce single active subscription rule
  const existingActive = await MessSubscription.findOne({
    residentId: targetResidentId,
    status: 'active'
  });
  if (existingActive) {
    return res.status(400).json({
      success: false,
      message: 'An active mess subscription already exists for this resident'
    });
  }

  const defaultFees = {
    fullDay: 3500,
    breakfastDinner: 2800,
    lunchOnly: 1800,
    dinnerOnly: 1800
  };

  const fee = monthlyFee !== undefined ? Number(monthlyFee) : (defaultFees[plan] || 3500);

  const subscription = await MessSubscription.create({
    residentId: targetResidentId,
    userId: targetUserId,
    plan,
    startDate: startDate ? new Date(startDate) : new Date(),
    endDate: endDate ? new Date(endDate) : null,
    status: 'active',
    monthlyFee: fee
  });

  const populated = await MessSubscription.findById(subscription._id)
    .populate('residentId', 'name phone roomId bedNumber')
    .populate('userId', 'name email');

  return res.status(201).json({
    success: true,
    message: 'Mess subscription created successfully',
    data: populated
  });
});

// @desc    Update mess subscription
// @route   PUT /api/mess/subscriptions/:id
// @access  Protected (Admin / Resident for self-cancellation)
export const updateSubscription = asyncHandler(async (req, res) => {
  const subscription = await MessSubscription.findById(req.params.id);
  if (!subscription) {
    return res.status(404).json({
      success: false,
      message: 'Subscription not found'
    });
  }

  // Resident permission & unsubscribe rule
  if (req.user.role === 'resident') {
    if (subscription.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Cannot modify another resident subscription'
      });
    }

    if (req.body.status === 'cancelled') {
      subscription.status = 'cancelled';
      subscription.endDate = new Date();
      await subscription.save();
      const populated = await MessSubscription.findById(subscription._id)
        .populate('residentId', 'name phone roomId bedNumber')
        .populate('userId', 'name email');
      return res.status(200).json({
        success: true,
        message: 'Mess subscription cancelled successfully',
        data: populated
      });
    }

    return res.status(403).json({
      success: false,
      message: 'Residents can only unsubscribe / cancel their own active plan'
    });
  }

  const { plan, status, endDate, monthlyFee } = req.body;

  if (plan !== undefined) subscription.plan = plan;
  if (status !== undefined) subscription.status = status;
  if (endDate !== undefined) subscription.endDate = endDate ? new Date(endDate) : null;
  if (monthlyFee !== undefined) subscription.monthlyFee = Number(monthlyFee);

  await subscription.save();

  const populated = await MessSubscription.findById(subscription._id)
    .populate('residentId', 'name phone roomId bedNumber')
    .populate('userId', 'name email');

  return res.status(200).json({
    success: true,
    message: 'Subscription updated successfully',
    data: populated
  });
});

// @desc    Submit food feedback
// @route   POST /api/mess/feedback
// @access  Protected (Resident only)
export const submitFeedback = asyncHandler(async (req, res) => {
  const { meal, mealType, rating, comment, comments, messMenuId, date } = req.body;

  const resident = await Resident.findOne({ userId: req.user._id });
  if (!resident) {
    return res.status(400).json({
      success: false,
      message: 'Active resident record required to submit feedback'
    });
  }

  const feedback = await FoodFeedback.create({
    residentId: resident._id,
    userId: req.user._id,
    messMenuId: messMenuId || null,
    date: date ? new Date(date) : new Date(),
    meal: meal || mealType || 'general',
    rating: Number(rating),
    comment: (comments || comment || '').trim()
  });

  return res.status(201).json({
    success: true,
    message: 'Food feedback submitted successfully',
    data: feedback
  });
});

// @desc    Get food feedbacks & statistics
// @route   GET /api/mess/feedback
// @access  Protected (Admin only)
export const getFeedback = asyncHandler(async (req, res) => {
  const { meal, rating, page = 1, limit = 20 } = req.query;
  const query = {};

  if (meal) query.meal = meal;
  if (rating) query.rating = Number(rating);

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, parseInt(limit, 10));
  const skip = (pageNum - 1) * limitNum;

  const total = await FoodFeedback.countDocuments(query);
  const feedbacks = await FoodFeedback.find(query)
    .populate('residentId', 'name phone roomId bedNumber')
    .populate('userId', 'name email')
    .populate('messMenuId', 'dayOfWeek date breakfast lunch dinner')
    .sort({ date: -1 })
    .skip(skip)
    .limit(limitNum);

  const ratingStats = await FoodFeedback.aggregate([
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        totalCount: { $sum: 1 }
      }
    }
  ]);

  const averageRating =
    ratingStats.length > 0 ? Number(ratingStats[0].averageRating.toFixed(2)) : 0;

  return res.status(200).json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum) || 1,
    averageRating,
    data: feedbacks
  });
});

export default {
  getMenus,
  getTodayMenu,
  getMenuById,
  createMenu,
  updateMenu,
  deleteMenu,
  getSubscriptions,
  createSubscription,
  updateSubscription,
  submitFeedback,
  getFeedback
};
