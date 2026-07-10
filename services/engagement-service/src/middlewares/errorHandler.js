function errorHandler(err, req, res, next) {
  const isOperational = err.isOperational === true;
  const statusCode = err.statusCode || 500;

  if (!isOperational) {
    console.error("[engagement-service] Unexpected error:", err);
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
