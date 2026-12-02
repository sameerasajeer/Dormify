import { z } from 'zod';
import { zObjectId } from '../middleware/validate.js';

export const messParamSchema = {
  params: z.object({
    id: zObjectId
  })
};

export const createMenuSchema = {
  body: z.object({
    date: z.union([z.string(), z.date()], { required_error: 'Date is required' }),
    dayOfWeek: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], {
      errorMap: () => ({ message: 'dayOfWeek must be a valid day name (Monday-Sunday)' })
    }),
    breakfast: z.string({ required_error: 'Breakfast menu is required' }).trim().min(1),
    lunch: z.string({ required_error: 'Lunch menu is required' }).trim().min(1),
    snacks: z.string().trim().optional(),
    dinner: z.string({ required_error: 'Dinner menu is required' }).trim().min(1),
    specialNote: z.string().trim().optional(),
    isVeg: z.boolean().optional()
  })
};

export const updateMenuSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    breakfast: z.string().trim().min(1).optional(),
    lunch: z.string().trim().min(1).optional(),
    snacks: z.string().trim().optional(),
    dinner: z.string().trim().min(1).optional(),
    specialNote: z.string().trim().optional(),
    isVeg: z.boolean().optional(),
    breakfastAvailable: z.boolean().optional(),
    lunchAvailable: z.boolean().optional(),
    snacksAvailable: z.boolean().optional(),
    dinnerAvailable: z.boolean().optional()
  })
};

export const createSubscriptionSchema = {
  body: z.object({
    plan: z.enum(['fullDay', 'breakfastDinner', 'lunchOnly', 'dinnerOnly'], {
      errorMap: () => ({ message: "Plan must be one of: 'fullDay', 'breakfastDinner', 'lunchOnly', 'dinnerOnly'" })
    }),
    startDate: z.union([z.string(), z.date()]).optional(),
    endDate: z.union([z.string(), z.date()]).optional().nullable(),
    monthlyFee: z.number().nonnegative().optional(),
    residentId: zObjectId.optional()
  })
};

export const submitFeedbackSchema = {
  body: z.object({
    rating: z.number({ required_error: 'Rating is required' }).int().min(1).max(5),
    mealType: z.enum(['breakfast', 'lunch', 'snacks', 'dinner', 'general']).optional(),
    comments: z.string({ required_error: 'Comments are required' }).trim().min(2, 'Comments must be at least 2 characters'),
    date: z.union([z.string(), z.date()]).optional()
  })
};

