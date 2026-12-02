import express from 'express';
import {
  getResidents,
  getResidentById,
  createResident,
  updateResident,
  checkIn,
  checkOut,
  getMyProfile
} from '../controllers/residentController.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  residentParamSchema,
  createResidentSchema,
  updateResidentSchema,
  checkOutSchema
} from '../validation/residentValidation.js';

const router = express.Router();

router.get('/', protect, authorize('admin', 'staff'), getResidents);
router.post('/', protect, authorize('admin'), validate(createResidentSchema), createResident);

// Resident own profile
router.get('/my-profile', protect, authorize('resident'), getMyProfile);

router.get('/:id', protect, authorize('admin', 'staff'), validate(residentParamSchema), getResidentById);
router.put('/:id', protect, authorize('admin'), validate(updateResidentSchema), updateResident);
router.put('/:id/checkin', protect, authorize('admin'), validate(residentParamSchema), checkIn);
router.put('/:id/checkout', protect, authorize('admin'), validate(checkOutSchema), checkOut);

export default router;
