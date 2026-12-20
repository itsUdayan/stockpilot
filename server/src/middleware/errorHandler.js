import mongoose from 'mongoose';
import env from '../config/env.js';

/**
 * Converts every error into a consistent JSON shape:
 *   { success: false, message: string, details?: [{ field, message }] }
 */
// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  let status = err.statusCode ?? 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'value';
    message = `A record with this ${field} already exists`;
    details = [{ field, message: `This ${field} is already in use` }];
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  }

  if (status >= 500) {
    console.error(err);
    if (env.isProduction) message = 'Internal server error';
  }

  res.status(status).json({ success: false, message, ...(details && { details }) });
}
