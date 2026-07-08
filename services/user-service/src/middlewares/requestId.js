const { v4: uuidv4 } = require("uuid");

/**
 * Attaches a unique request ID to every incoming request. This ID should
 * be propagated through RabbitMQ event headers and logged at every step,
 * so a single user action can be traced across service boundaries in logs
 * (e.g. "why did this post never get moderated?" becomes traceable end
 * to end). Fully wired into structured logging in Phase 14.
 */
function requestIdMiddleware(req, res, next) {
  req.requestId = req.header("x-request-id") || uuidv4();
  res.setHeader("x-request-id", req.requestId);
  next();
}

module.exports = requestIdMiddleware;
