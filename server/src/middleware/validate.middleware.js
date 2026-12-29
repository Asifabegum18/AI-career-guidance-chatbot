import { AppError } from '../utils/AppError.js';

/**
 * Validates req.body against a Zod schema and attaches parsed data back to req.body.
 */
export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const fieldErrors = result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', fieldErrors));
  }
  req.body = result.data;
  return next();
};
