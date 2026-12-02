import express from 'express';
import {
  getComplaints,
  getComplaintById,
  createComplaint,
  updateComplaint,
  getMyComplaints,
  assignComplaint
} from '../controllers/complaintController.js';
import { protect, authorize, blockPendingResident } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  complaintParamSchema,
  createComplaintSchema,
  updateComplaintSchema,
  assignComplaintSchema
} from '../validation/complaintValidation.js';

const router = express.Router();

router.use(protect, blockPendingResident);

router.get('/', getComplaints);
router.post('/', authorize('resident', 'admin'), validate(createComplaintSchema), createComplaint);

// Resident own complaints
router.get('/my', authorize('resident'), getMyComplaints);

router.get('/:id', validate(complaintParamSchema), getComplaintById);
router.put('/:id', validate(updateComplaintSchema), updateComplaint);
router.put('/:id/assign', authorize('admin'), validate(assignComplaintSchema), assignComplaint);

export default router;
