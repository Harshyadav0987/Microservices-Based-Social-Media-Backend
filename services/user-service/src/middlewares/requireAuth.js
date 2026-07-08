/**
 * IMPORTANT ARCHITECTURE NOTE:
 * This service does NOT verify JWTs itself. The API Gateway (Phase 12) is
 * the single place that terminates JWT verification, since it's the only
 * internet-facing entry point. Once verified, the Gateway forwards the
 * authenticated user's id as an internal header (x-user-id) to whichever
 * downstream service the request is routed to.
 *
 * This works safely ONLY because of the Docker network design from
 * Phase 2: internal services use `expose`, not `ports`, so nothing outside
 * the Docker network can reach user-service directly and forge this
 * header. The Gateway is a trust boundary enforced at the network level,
 * not just by convention.
 *
 * DEV_BYPASS_AUTH lets you hit this service directly with Postman before
 * the Gateway (Phase 12) or Auth Service (Phase 5) exist yet - remove/guard
 * this in any real deployment.
 */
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
