import mongoose from 'mongoose';
import { AppError } from './AppError.js';

/**
 * Wraps async Express handlers to forward errors to the centralized error middleware.
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Validates a MongoDB ObjectId parameter and throws a 400 AppError if malformed.
 */
export const assertValidObjectId = (id, label = 'Resource ID') => {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}.`, 400, 'INVALID_OBJECT_ID');
  }
};
