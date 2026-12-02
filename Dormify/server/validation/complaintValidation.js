import { z } from 'zod';
import { zObjectId } from '../middleware/validate.js';

export const complaintParamSchema = {
  params: z.object({
    id: zObjectId
  })
};

export const createComplaintSchema = {
  body: z.object({
    category: z
      .string({ required_error: 'Category is required' })
      .trim()
      .transform((val) => val.toLowerCase())
      .pipe(
        z.enum(
          [
            'electrical',
            'plumbing',
            'carpentry',
            'furniture',
            'cleaning',
            'cleanliness',
            'wifi',
            'internet',
            'appliance',
            'security',
            'noise',
            'food',
            'mess',
            'other'
          ],
          {
            errorMap: () => ({
              message:
                'Category must be one of: electrical, plumbing, carpentry, furniture, cleaning, cleanliness, wifi, internet, appliance, security, noise, food, mess, other'
            })
          }
        )
      ),
    title: z.string({ required_error: 'Title is required' }).trim().min(2, 'Title must be at least 2 characters'),
    description: z.string({ required_error: 'Description is required' }).trim().min(2, 'Description must be at least 2 characters'),
    priority: z.enum(['low', 'medium', 'high', 'emergency']).optional(),
    residentId: zObjectId.optional()
  })
};

export const updateComplaintSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    status: z
      .string()
      .trim()
      .transform((val) => (val === 'in-progress' ? 'inProgress' : val))
      .pipe(z.enum(['pending', 'inProgress', 'resolved', 'cancelled']))
      .optional(),
    adminNotes: z.string().trim().optional(),
    priority: z.enum(['low', 'medium', 'high', 'emergency']).optional(),
    assignedTo: zObjectId.optional()
  })
};

export const assignComplaintSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    assignedTo: zObjectId
  })
};

