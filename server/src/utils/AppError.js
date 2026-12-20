/**
 * An error that is safe to show to API clients. The error handler turns it into
 * a JSON response with the given HTTP status code.
 */
export default class AppError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}
