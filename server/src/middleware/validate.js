import AppError from '../utils/AppError.js';

/**
 * Validates req.params / req.query / req.body against Zod schemas.
 * Parsed (trimmed, coerced, defaulted) values are exposed on req.validated so
 * controllers never touch raw input. Unknown body fields are stripped by Zod.
 */
export default function validate(schemas) {
  return (req, res, next) => {
    req.validated = {};
    for (const key of ['params', 'query', 'body']) {
      if (!schemas[key]) continue;
      const result = schemas[key].safeParse(req[key] ?? {});
      if (!result.success) {
        const details = result.error.issues.map((issue) => ({
          field: issue.path.join('.') || key,
          message: issue.message,
        }));
        return next(new AppError(400, 'Validation failed', details));
      }
      req.validated[key] = result.data;
    }
    next();
  };
}
