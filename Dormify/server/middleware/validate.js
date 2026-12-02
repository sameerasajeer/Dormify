import { z } from 'zod';
import mongoose from 'mongoose';

// Custom ObjectId validator
export const zObjectId = z
  .string({ required_error: 'ID is required', invalid_type_error: 'ID must be a string' })
  .trim()
  .min(1, 'ID cannot be empty')
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: 'Invalid ID format'
  });

/**
 * Express middleware to validate request payload (body, query, and/or params)
 * @param {Object} schemas - { body?: z.ZodSchema, query?: z.ZodSchema, params?: z.ZodSchema }
 */
export const validate = (schemas) => (req, res, next) => {
  try {
    if (schemas.params) {
      req.params = schemas.params.parse(req.params);
    }
    if (schemas.query) {
      req.query = schemas.query.parse(req.query);
    }
    if (schemas.body) {
      req.body = schemas.body.parse(req.body);
    }
    return next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const formattedErrors = {};
      error.issues.forEach((issue) => {
        const path = issue.path.join('.') || 'payload';
        let msg = issue.message;
        if (msg.includes('expected string, received undefined') || msg.includes('Required')) {
          msg = `${path} is required`;
        }
        formattedErrors[path] = msg;
      });

      return res.status(400).json({
        success: false,
        message: 'Validation failed: ' + (Object.values(formattedErrors)[0] || 'Invalid input'),
        errors: formattedErrors
      });
    }
    return next(error);
  }
};

export default validate;

