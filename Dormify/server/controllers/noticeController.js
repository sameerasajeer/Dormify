import Notice from '../models/Notice.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    Get notices
// @route   GET /api/notices
// @access  Protected
export const getNotices = asyncHandler(async (req, res) => {
  const {
    category,
    isImportant,
    includeUnpublished,
    page = 1,
    limit = 20
  } = req.query;

  const query = {};

  if (req.user.role === 'admin' && includeUnpublished === 'true') {
    // Show all
  } else {
    query.isPublished = true;
    query.$or = [
      { expiresAt: null },
      { expiresAt: { $gte: new Date() } }
    ];
  }

  // Non-admins only see notices targeted to 'all' or their specific role
  if (req.user.role !== 'admin') {
    query.targetRole = { $in: ['all', req.user.role, null, undefined] };
  }

  if (category && category !== 'All') {
    query.category = category.toLowerCase();
  }
  if (isImportant !== undefined) {
    query.isImportant = isImportant === 'true';
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, parseInt(limit, 10));
  const skip = (pageNum - 1) * limitNum;

  const total = await Notice.countDocuments(query);
  const notices = await Notice.find(query)
    .populate('createdBy', 'name email role')
    .populate('visitorId', 'visitorName visitorPhone purpose idProofType idProofNumber entryTime expectedDeparture approvalStatus gatePassCode')
    .sort({ isImportant: -1, publishedAt: -1 })
    .skip(skip)
    .limit(limitNum);

  const formatted = notices.map((n) => {
    const obj = n.toObject();
    obj.description = obj.content; // Compat for frontend components reading .description
    obj.isRead = Array.isArray(obj.readBy) && obj.readBy.some((uid) => uid.toString() === req.user._id.toString());
    return obj;
  });

  return res.status(200).json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum) || 1,
    count: formatted.length,
    data: formatted
  });
});

// @desc    Get single notice by ID
// @route   GET /api/notices/:id
// @access  Protected
export const getNoticeById = asyncHandler(async (req, res) => {
  const notice = await Notice.findById(req.params.id).populate(
    'createdBy',
    'name email role'
  );

  if (!notice) {
    return res.status(404).json({
      success: false,
      message: 'Notice not found'
    });
  }

  if (!notice.isPublished && req.user.role !== 'admin') {
    return res.status(404).json({
      success: false,
      message: 'Notice is not currently published'
    });
  }

  const obj = notice.toObject();
  obj.description = obj.content;
  obj.isRead = Array.isArray(obj.readBy) && obj.readBy.some((uid) => uid.toString() === req.user._id.toString());

  return res.status(200).json({
    success: true,
    data: obj
  });
});

// @desc    Create a new notice
// @route   POST /api/notices
// @access  Protected (Admin only)
export const createNotice = asyncHandler(async (req, res) => {
  const {
    title,
    content,
    description,
    category,
    isImportant,
    isPublished,
    expiresAt
  } = req.body;

  const finalContent = (content || description || '').trim();

  const notice = await Notice.create({
    title: title.trim(),
    content: finalContent,
    category: category || 'general',
    isImportant: Boolean(isImportant),
    isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
    publishedAt: new Date(),
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    createdBy: req.user._id
  });

  const populated = await Notice.findById(notice._id).populate(
    'createdBy',
    'name email role'
  );

  const obj = populated.toObject();
  obj.description = obj.content;

  return res.status(201).json({
    success: true,
    message: 'Notice created successfully',
    data: obj
  });
});

// @desc    Update a notice (Whitelisted updates)
// @route   PUT /api/notices/:id
// @access  Protected (Admin only)
export const updateNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    return res.status(404).json({
      success: false,
      message: 'Notice not found'
    });
  }

  const { title, content, description, category, isImportant, isPublished, expiresAt } = req.body;

  if (title !== undefined) notice.title = title.trim();
  if (content !== undefined || description !== undefined) {
    notice.content = (content || description).trim();
  }
  if (category !== undefined) notice.category = category;
  if (isImportant !== undefined) notice.isImportant = Boolean(isImportant);
  if (isPublished !== undefined) notice.isPublished = Boolean(isPublished);
  if (expiresAt !== undefined) notice.expiresAt = expiresAt ? new Date(expiresAt) : null;

  await notice.save();

  const populated = await Notice.findById(notice._id).populate(
    'createdBy',
    'name email role'
  );

  const obj = populated.toObject();
  obj.description = obj.content;

  return res.status(200).json({
    success: true,
    message: 'Notice updated successfully',
    data: obj
  });
});

// @desc    Delete a notice
// @route   DELETE /api/notices/:id
// @access  Protected (Admin only)
export const deleteNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    return res.status(404).json({
      success: false,
      message: 'Notice not found'
    });
  }

  await Notice.findByIdAndDelete(req.params.id);

  return res.status(200).json({
    success: true,
    message: 'Notice deleted successfully'
  });
});

// @desc    Mark a notice as read by current user
// @route   PUT /api/notices/:id/read
// @access  Protected
export const markNoticeAsRead = asyncHandler(async (req, res) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    return res.status(404).json({
      success: false,
      message: 'Notice not found'
    });
  }

  if (!notice.readBy) {
    notice.readBy = [];
  }

  const alreadyRead = notice.readBy.some((uid) => uid.toString() === req.user._id.toString());
  if (!alreadyRead) {
    notice.readBy.push(req.user._id);
    await notice.save();
  }

  const obj = notice.toObject();
  obj.description = obj.content;
  obj.isRead = true;

  return res.status(200).json({
    success: true,
    data: obj
  });
});

// @desc    Mark all published notices as read by current user
// @route   POST /api/notices/mark-all-read
// @access  Protected
export const markAllNoticesAsRead = asyncHandler(async (req, res) => {
  await Notice.updateMany(
    { isPublished: true, readBy: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id } }
  );

  return res.status(200).json({
    success: true,
    message: 'All notices marked as read'
  });
});

export default {
  getNotices,
  getNoticeById,
  createNotice,
  updateNotice,
  deleteNotice,
  markNoticeAsRead,
  markAllNoticesAsRead
};
