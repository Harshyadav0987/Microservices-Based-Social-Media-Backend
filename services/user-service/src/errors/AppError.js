/**
 * Base class for all operational (expected) errors in this service.
 * Distinguishing "operational" errors (bad input, not found, conflict)
 * from programming errors (bugs, unhandled exceptions) matters because
 * the centralized error handler responds very differently to each:
 * operational errors get a clean 4xx JSON response, programming errors
 * get logged loudly and return a generic 500 (never leaking stack traces
 * to the client).
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
