import { z } from 'zod';
import { zObjectId } from '../middleware/validate.js';

export const residentParamSchema = {
  params: z.object({
    id: zObjectId
  })
};

export const createResidentSchema = {
  body: z.object({
    name: z.string({ required_error: 'Resident name is required' }).trim().min(2, 'Name must be at least 2 characters'),
    email: z.string({ required_error: 'Resident email is required' }).trim().email('Invalid email address'),
    phone: z.string().trim().optional(),
    roomId: zObjectId.optional().nullable(),
    bedNumber: z.union([z.string(), z.number()]).transform((v) => String(v).trim()).optional().nullable(),
    emergencyContact: z
      .object({
        name: z.string().trim().optional(),
        phone: z.string().trim().optional(),
        relation: z.string().trim().optional()
      })
      .optional(),
    address: z.string().trim().optional(),
    idType: z.enum(['aadhaar', 'passport', 'voterId', 'drivingLicense', 'nationalId', 'other']).optional(),
    idNumber: z.string().trim().optional(),
    checkInDate: z.string().or(z.date()).optional(),
    photoUrl: z.string().trim().optional()
  })
};

export const updateResidentSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    name: z.string().trim().min(2).optional(),
    phone: z.string().trim().optional(),
    emergencyContact: z
      .object({
        name: z.string().trim().optional(),
        phone: z.string().trim().optional(),
        relation: z.string().trim().optional()
      })
      .optional(),
    address: z.string().trim().optional(),
    idType: z.enum(['aadhaar', 'passport', 'voterId', 'drivingLicense', 'nationalId', 'other']).optional(),
    idNumber: z.string().trim().optional(),
    photoUrl: z.string().trim().optional(),
    status: z.enum(['pending', 'active', 'inactive', 'checkedOut']).optional()
  })
};

export const checkOutSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    confirmUnpaidDues: z.boolean().optional()
  }).optional()
};

