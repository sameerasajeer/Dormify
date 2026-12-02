import express from 'express';
import {
  createTransferRequest,
  getMyTransfers,
  getTransfers,
  approveTransfer,
  rejectTransfer
} from '../controllers/roomTransferController.js';
import { protect, authorize, blockPendingResident } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

// Resident routes
router.post('/', createTransferRequest);
router.get('/my', getMyTransfers);

// Admin-only routes
router.get('/', authorize('admin'), getTransfers);
router.put('/:id/approve', authorize('admin'), approveTransfer);
router.put('/:id/reject', authorize('admin'), rejectTransfer);

export default router;

