/**
 * Centralized error handler - the ONLY place in the service that formats
 * error responses. Maps expected operational errors to 4xx payloads
 * and logs uncaught 5xx program crashes without leaking internal stacks.
 */
function errorHandler(err, req, res, next) {
  const isOperational = err.isOperational === true;
  const statusCode = err.statusCode || 500;

  if (!isOperational) {
    console.error("[post-service] Unexpected error:", err);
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
