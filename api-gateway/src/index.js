/*
 * API Gateway
 * Placeholder entrypoint for Phase 2 (Docker Setup).
 * Full JWT verification, rate limiting, and proxy routing are built out in Phase 12.
 *
 * IMPORTANT: this is the ONLY service exposed to the outside world.
 * Every other service sits on the internal Docker network and is unreachable
 * from the host except through this gateway.
 */
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const app = express();
const PORT = process.env.PORT || 8080;

app.use(helmet());
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

// Service registry - internal Docker DNS names, resolved via the shared network.
// Filled in fully with http-proxy-middleware in Phase 12.
const SERVICE_REGISTRY = {
  auth: process.env.AUTH_SERVICE_URL || "http://auth-service:4001",
  user: process.env.USER_SERVICE_URL || "http://user-service:4002",
  post: process.env.POST_SERVICE_URL || "http://post-service:4003",
  story: process.env.STORY_SERVICE_URL || "http://story-service:4004",
  media: process.env.MEDIA_SERVICE_URL || "http://media-service:4005",
  engagement: process.env.ENGAGEMENT_SERVICE_URL || "http://engagement-service:4007",
  feed: process.env.FEED_SERVICE_URL || "http://feed-service:4008",
  notification: process.env.NOTIFICATION_SERVICE_URL || "http://notification-service:4009",
  search: process.env.SEARCH_SERVICE_URL || "http://search-service:4010",
  // moderation-service is intentionally absent - it has no REST surface,
  // it only communicates over RabbitMQ.
};

app.get("/health", (req, res) => {
  res.status(200).json({
    service: "api-gateway",
    status: "ok",
    registry: Object.keys(SERVICE_REGISTRY),
    timestamp: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log("[api-gateway] listening on port " + PORT);
});
