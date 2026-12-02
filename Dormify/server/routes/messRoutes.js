import express from 'express';
import {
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
} from '../controllers/messController.js';
import { protect, authorize, blockPendingResident } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  messParamSchema,
  createMenuSchema,
  updateMenuSchema,
  createSubscriptionSchema,
  submitFeedbackSchema
} from '../validation/messValidation.js';

const router = express.Router();

router.use(protect, blockPendingResident);

// Mess Menu routes
router.get('/menu', getMenus);
router.get('/menu/today', getTodayMenu);
router.post('/menu', authorize('admin', 'staff'), validate(createMenuSchema), createMenu);
router.get('/menu/:id', validate(messParamSchema), getMenuById);
router.put('/menu/:id', authorize('admin', 'staff'), validate(updateMenuSchema), updateMenu);
router.delete('/menu/:id', authorize('admin', 'staff'), validate(messParamSchema), deleteMenu);

// Subscription routes
router.get('/subscriptions', authorize('admin', 'resident'), getSubscriptions);
router.post('/subscriptions', validate(createSubscriptionSchema), createSubscription);
router.put('/subscriptions/:id', authorize('admin', 'resident'), validate(messParamSchema), updateSubscription);

// Feedback routes
router.post('/feedback', authorize('resident'), validate(submitFeedbackSchema), submitFeedback);
router.get('/feedback', authorize('admin'), getFeedback);

export default router;
