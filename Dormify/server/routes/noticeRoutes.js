import express from 'express';
import {
  getNotices,
  getNoticeById,
  createNotice,
  updateNotice,
  deleteNotice,
  markNoticeAsRead,
  markAllNoticesAsRead
} from '../controllers/noticeController.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  noticeParamSchema,
  createNoticeSchema,
  updateNoticeSchema
} from '../validation/noticeValidation.js';

const router = express.Router();

router.get('/', protect, getNotices);
router.post('/mark-all-read', protect, markAllNoticesAsRead);
router.put('/:id/read', protect, validate(noticeParamSchema), markNoticeAsRead);
router.get('/:id', protect, validate(noticeParamSchema), getNoticeById);

router.post('/', protect, authorize('admin'), validate(createNoticeSchema), createNotice);
router.put('/:id', protect, authorize('admin'), validate(updateNoticeSchema), updateNotice);
router.delete('/:id', protect, authorize('admin'), validate(noticeParamSchema), deleteNotice);

export default router;
