import { z } from 'zod';
import { zObjectId } from '../middleware/validate.js';

export const visitorParamSchema = {
  params: z.object({
    id: zObjectId
  })
};

export const createVisitorSchema = {
  body: z.object({
    visitorName: z.string({ required_error: 'Visitor name is required' }).trim().min(2, 'Visitor name must be at least 2 characters'),
    purpose: z.string({ required_error: 'Visit purpose is required' }).trim().min(2, 'Purpose must be at least 2 characters'),
    phone: z.string().trim().min(5, 'Phone must be at least 5 digits').optional(),
    visitorPhone: z.string().trim().min(5, 'Phone must be at least 5 digits').optional(),
    residentId: zObjectId.optional(),
    roomNumber: z.union([z.string(), z.number()]).transform((v) => String(v).trim()).optional(),
    entryTime: z.union([z.string(), z.date()]).optional(),
    expectedArrival: z.union([z.string(), z.date()]).optional(),
    exitTime: z.union([z.string(), z.date()]).optional().nullable(),
    expectedDeparture: z.union([z.string(), z.date()]).optional().nullable(),
    relation: z.string().trim().optional(),
    idProof: z.string().trim().optional(),
    idProofType: z.string().trim().optional(),
    idProofNumber: z.string().trim().optional(),
    idProofDocument: z.string().trim().optional()
  }).refine((data) => data.phone || data.visitorPhone, {
    message: 'Contact phone number is required',
    path: ['phone']
  })
};

export const updateVisitorSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    exitTime: z.union([z.string(), z.date()]).optional(),
    remarks: z.string().trim().optional(),
    status: z.enum(['in-premises', 'checked-out', 'expected', 'rejected', 'pending', 'approved']).optional(),
    approvalStatus: z.enum(['pending', 'approved', 'rejected']).optional()
  })
};

export const approveVisitorSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    remarks: z.string().trim().optional()
  }).optional()
};

export const rejectVisitorSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    reason: z.string().trim().optional(),
    remarks: z.string().trim().optional()
  }).optional()
};

