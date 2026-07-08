/**
 * Centralized error handler - the ONLY place in the service that formats
 * error responses. Without this, every controller would need its own
 * try/catch + res.status(...).json(...) boilerplate, and inconsistent
 * error shapes make client-side error handling miserable.
 *
 * Must be registered LAST in the middleware chain (after all routes).
 */
function errorHandler(err, req, res, next) {
  const isOperational = err.isOperational === true;
  const statusCode = err.statusCode || 500;

  if (!isOperational) {
    // Unexpected/programming error - log full detail server-side,
    // never leak stack traces or internals to the client.
    console.error("[user-service] Unexpected error:", err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message: isOperational ? err.message : "Internal server error",
      requestId: req.requestId || null,
    },
  });
}

module.exports = errorHandler;
