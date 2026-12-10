import { AppError } from '../utils/AppError.js';

/**
 * Validates and replaces req[source] with the parsed (trimmed/coerced) value.
 * Validation failures become a 400 with per-field messages.
 */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
      message: issue.message,
    }));
    return next(AppError.badRequest('Validation failed', details));
  }
  // Express 5 exposes req.query as a getter, so store parsed queries separately.
  if (source === 'query') req.validatedQuery = result.data;
  else req[source] = result.data;
  return next();
};
