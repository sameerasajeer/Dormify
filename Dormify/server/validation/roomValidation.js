import { z } from 'zod';
import { zObjectId } from '../middleware/validate.js';

export const roomParamSchema = {
  params: z.object({
    id: zObjectId
  })
};

export const createRoomSchema = {
  body: z.object({
    roomNumber: z.string({ required_error: 'Room number is required' }).trim().min(1, 'Room number cannot be empty'),
    floor: z.number({ required_error: 'Floor is required' }).int('Floor must be an integer').nonnegative('Floor cannot be negative'),
    type: z.enum(['single', 'double', 'triple', 'dormitory'], {
      errorMap: () => ({ message: "Room type must be 'single', 'double', 'triple', or 'dormitory'" })
    }),
    capacity: z.number({ required_error: 'Capacity is required' }).int().positive('Capacity must be at least 1 bed'),
    rentPerBed: z.number({ required_error: 'Rent per bed is required' }).nonnegative('Rent per bed cannot be negative'),
    amenities: z.array(z.string()).optional(),
    status: z.enum(['available', 'occupied', 'maintenance']).optional(),
    description: z.string().trim().optional(),
    images: z.array(z.string()).optional(),
    beds: z.array(z.any()).optional()
  })
};

export const updateRoomSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    roomNumber: z.string().trim().min(1).optional(),
    floor: z.number().int().nonnegative().optional(),
    type: z.enum(['single', 'double', 'triple', 'dormitory']).optional(),
    capacity: z.number().int().positive().optional(),
    rentPerBed: z.number().nonnegative().optional(),
    amenities: z.array(z.string()).optional(),
    status: z.enum(['available', 'occupied', 'maintenance']).optional(),
    description: z.string().trim().optional(),
    images: z.array(z.string()).optional(),
    beds: z.array(z.any()).optional()
  })
};

export const assignResidentSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    residentId: zObjectId,
    bedNumber: z.union([z.string(), z.number()]).transform((v) => String(v).trim()).optional()
  })
};

export const unassignResidentSchema = {
  params: z.object({
    id: zObjectId
  }),
  body: z.object({
    residentId: zObjectId
  })
};

export const moveResidentSchema = {
  body: z.object({
    residentId: zObjectId,
    toRoomId: zObjectId,
    toBedNumber: z.union([z.string(), z.number()]).transform((v) => String(v).trim())
  })
};

