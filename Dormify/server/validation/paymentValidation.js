import { z } from 'zod';
import { zObjectId } from '../middleware/validate.js';

export const paymentParamSchema = {
  params: z.object({
    id: zObjectId
  })
};

export const createPaymentSchema = {
  body: z.object({
    residentId: zObjectId,
    type: z.enum(['rent', 'deposit', 'mess', 'electricity', 'maintenance', 'fine', 'other']).optional(),
    amount: z.number({ required_error: 'Amount is required' }).positive('Payment amount must be greater than 0'),
    dueDate: z.string({ required_error: 'Due date is required' }).or(z.date()),
    paidDate: z.string().or(z.date()).optional().nullable(),
    status: z.enum(['pending', 'paid', 'overdue', 'cancelled']).optional(),
    month: z.string().trim().optional(),
    description: z.string().trim().optional()
  })
};

export const updatePaymentStatusSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    status: z.enum(['pending', 'paid', 'overdue', 'cancelled']).optional(),
    paidDate: z.string().or(z.date()).optional().nullable(),
    correctionRemark: z.string().trim().optional(),
    amount: z.number().positive('Amount must be positive').optional()
  })
};

export const paymentCorrectionSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    remark: z.string({ required_error: 'Correction remark is required for audit trail' }).trim().min(3, 'Remark must be at least 3 characters'),
    newAmount: z.number({ required_error: 'New amount is required' }).positive('New amount must be positive')
  })
};

