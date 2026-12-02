import express from 'express';
import {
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
} from '../controllers/visitorController.js';
import { protect, authorize, blockPendingResident } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  visitorParamSchema,
  createVisitorSchema,
  updateVisitorSchema,
  approveVisitorSchema,
  rejectVisitorSchema
} from '../validation/visitorValidation.js';

const router = express.Router();

router.use(protect, blockPendingResident);

router.get('/', getVisitors);
router.get('/today', authorize('admin', 'staff'), getTodayVisitors);
router.get('/my', authorize('resident'), getMyVisitors);

router.get('/:id', validate(visitorParamSchema), getVisitorById);
// Staff CANNOT create visitors. Only Admin and Resident can create/pre-register visitors.
router.post('/', authorize('admin', 'resident'), validate(createVisitorSchema), createVisitor);
router.put('/:id', authorize('admin'), validate(updateVisitorSchema), updateVisitor);
router.put('/:id/approve', authorize('admin'), validate(approveVisitorSchema), approveVisitor);
router.put('/:id/reject', authorize('admin'), validate(rejectVisitorSchema), rejectVisitor);
router.put('/:id/checkout', validate(visitorParamSchema), checkOutVisitor);

// Delete visitor history (Clear all or delete specific record)
router.delete('/my/all', authorize('resident'), clearMyVisitors);
router.delete('/:id', authorize('admin', 'resident'), validate(visitorParamSchema), deleteVisitor);

export default router;
