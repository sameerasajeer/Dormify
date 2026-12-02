import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  register,
  login,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
  changePassword,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  approveResident,
  rejectResident
} from '../controllers/authController.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  createUserSchema,
  updateUserSchema,
  approveResidentSchema,
  userParamSchema
} from '../validation/authValidation.js';

const router = express.Router();

// Strict rate limiter for authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts from this IP address. Please try again after 15 minutes.'
  }
});

// Public authentication routes
router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password/:token', authLimiter, resetPassword);

// Authenticated user profile routes
router.get('/me', protect, getMe);
router.put('/profile', protect, validate(updateProfileSchema), updateProfile);
router.put('/change-password', protect, validate(changePasswordSchema), changePassword);

// Admin-only user management routes
router.get('/users', protect, authorize('admin'), getUsers);
router.post('/users', protect, authorize('admin'), validate(createUserSchema), createUser);
router.put('/users/:id', protect, authorize('admin'), validate(updateUserSchema), updateUser);
router.delete('/users/:id', protect, authorize('admin'), validate(userParamSchema), deleteUser);
router.put('/residents/:id/approve', protect, authorize('admin'), validate(approveResidentSchema), approveResident);
router.put('/residents/:id/reject', protect, authorize('admin'), validate(userParamSchema), rejectResident);

export default router;
