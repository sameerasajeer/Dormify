import { z } from 'zod';
import { zObjectId } from '../middleware/validate.js';

export const registerSchema = {
  body: z.object({
    name: z.string({ required_error: 'Name is required' }).trim().min(2, 'Name must be at least 2 characters'),
    email: z.string({ required_error: 'Email is required' }).trim().email('Invalid email address'),
    password: z.string({ required_error: 'Password is required' }).min(6, 'Password must be at least 6 characters'),
    phone: z.string().trim().optional(),
    address: z.string().trim().optional(),
    role: z.any().optional() // Ignored on server, forces resident
  })
};

export const loginSchema = {
  body: z.object({
    email: z.string({ required_error: 'Email is required' }).trim().email('Invalid email address'),
    password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required')
  })
};

export const updateProfileSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').optional(),
    phone: z.string().trim().optional(),
    address: z.string().trim().optional(),
    profilePhoto: z.string().trim().optional(),
    photoUrl: z.string().trim().optional()
  })
};

export const changePasswordSchema = {
  body: z.object({
    currentPassword: z.string({ required_error: 'Current password is required' }).min(1, 'Current password is required'),
    newPassword: z.string({ required_error: 'New password is required' }).min(6, 'New password must be at least 6 characters'),
    confirmPassword: z.string().optional()
  })
};

export const createUserSchema = {
  body: z.object({
    name: z.string({ required_error: 'Name is required' }).trim().min(2, 'Name must be at least 2 characters'),
    email: z.string({ required_error: 'Email is required' }).trim().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters').optional().or(z.literal('')),
    role: z.enum(['admin', 'staff', 'resident'], { errorMap: () => ({ message: "Role must be 'admin', 'staff', or 'resident'" }) }),
    phone: z.string().trim().optional(),
    address: z.string().trim().optional(),
    messDuty: z.boolean().optional()
  })
};

export const updateUserSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    name: z.string().trim().min(2).optional(),
    phone: z.string().trim().optional(),
    address: z.string().trim().optional(),
    role: z.enum(['admin', 'staff', 'resident']).optional(),
    isActive: z.boolean().optional(),
    messDuty: z.boolean().optional(),
    newPassword: z.string().min(6).optional(),
    resetPassword: z.boolean().optional()
  })
};

export const approveResidentSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    roomId: zObjectId,
    bedNumber: z.string().min(1, 'Bed number is required')
  })
};

export const userParamSchema = {
  params: z.object({
    id: zObjectId
  })
};

