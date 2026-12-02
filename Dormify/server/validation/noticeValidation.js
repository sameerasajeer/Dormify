import { z } from 'zod';
import { zObjectId } from '../middleware/validate.js';

export const noticeParamSchema = {
  params: z.object({
    id: zObjectId
  })
};

export const createNoticeSchema = {
  body: z.object({
    title: z.string({ required_error: 'Notice title is required' }).trim().min(2, 'Title must be at least 2 characters'),
    content: z.string().trim().optional(),
    description: z.string().trim().optional(),
    category: z
      .string()
      .trim()
      .transform((val) => {
        const lower = val.toLowerCase();
        if (lower === 'administration') return 'general';
        if (lower === 'it / facilities' || lower === 'facilities') return 'maintenance';
        if (lower === 'mess & events' || lower === 'events') return 'event';
        if (lower === 'safety' || lower === 'important') return 'urgent';
        return lower;
      })
      .pipe(z.enum(['general', 'urgent', 'maintenance', 'food', 'event']))
      .optional(),
    isImportant: z.boolean().optional(),
    isPublished: z.boolean().optional(),
    expiresAt: z.union([z.string(), z.date()]).optional().nullable()
  }).refine((data) => Boolean(data.content || data.description), {
    message: 'Notice content or description is required',
    path: ['content']
  })
};

export const updateNoticeSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    title: z.string().trim().min(2).optional(),
    content: z.string().trim().optional(),
    description: z.string().trim().optional(),
    category: z
      .string()
      .trim()
      .transform((val) => {
        const lower = val.toLowerCase();
        if (lower === 'administration') return 'general';
        if (lower === 'it / facilities' || lower === 'facilities') return 'maintenance';
        if (lower === 'mess & events' || lower === 'events') return 'event';
        if (lower === 'safety' || lower === 'important') return 'urgent';
        return lower;
      })
      .pipe(z.enum(['general', 'urgent', 'maintenance', 'food', 'event']))
      .optional(),
    isImportant: z.boolean().optional(),
    isPublished: z.boolean().optional(),
    expiresAt: z.union([z.string(), z.date()]).optional().nullable()
  })
};
