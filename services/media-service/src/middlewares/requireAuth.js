function requireAuth(req, res, next) {
  const headerUserId = req.header("x-user-id");

  if (headerUserId) {
    req.userId = headerUserId;
    return next();
  }

  if (process.env.DEV_BYPASS_AUTH === "true" && req.query.devUserId) {
    req.userId = req.query.devUserId;
    return next();
  }

  return res.status(401).json({
    success: false,
    error: { message: "Missing authenticated user context" },
  });
}

module.exports = requireAuth;
