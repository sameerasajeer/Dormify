import express from 'express';
import {
  getPayments,
  getPaymentById,
  createPayment,
  recordPayment,
  updatePaymentStatus,
  addCorrection,
  deletePayment,
  getMyPayments,
  getDuesReport,
  generateMonthlyRent,
  createRazorpayOrder,
  verifyRazorpayPayment
} from '../controllers/paymentController.js';
import { protect, authorize, blockPendingResident } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  paymentParamSchema,
  createPaymentSchema,
  updatePaymentStatusSchema,
  paymentCorrectionSchema
} from '../validation/paymentValidation.js';

const router = express.Router();

router.use(protect, blockPendingResident);

router.get('/', authorize('admin', 'resident'), getPayments);
router.get('/my', authorize('resident'), getMyPayments);
router.get('/dues-report', authorize('admin'), getDuesReport);
router.post('/generate-monthly-rent', authorize('admin'), generateMonthlyRent);
router.post('/create-order', authorize('admin', 'resident'), createRazorpayOrder);
router.post('/verify-payment', authorize('admin', 'resident'), verifyRazorpayPayment);

router.get('/:id', authorize('admin', 'resident'), validate(paymentParamSchema), getPaymentById);
router.post('/', authorize('admin'), validate(createPaymentSchema), createPayment);
router.post('/:id/record', authorize('admin', 'resident'), validate(paymentParamSchema), recordPayment);
router.put('/:id/status', authorize('admin'), validate(updatePaymentStatusSchema), updatePaymentStatus);
router.post('/:id/correction', authorize('admin'), validate(paymentCorrectionSchema), addCorrection);
router.delete('/:id', authorize('admin'), validate(paymentParamSchema), deletePayment);

export default router;
