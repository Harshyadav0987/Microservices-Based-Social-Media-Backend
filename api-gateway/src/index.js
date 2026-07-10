const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const jwt = require("jsonwebtoken");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const { rateLimit } = require("express-rate-limit");
const RedisStore = require("rate-limit-redis").default;
const Redis = require("ioredis");
const { v4: uuidv4 } = require("uuid");

const app = express();
const PORT = process.env.PORT || 8080;
const REDIS_URL = process.env.REDIS_URL || "redis://redis:6379";

const redisClient = new Redis(REDIS_URL);

app.use(helmet());
app.use(cors());

// Central Correlation ID Trace Context
app.use((req, res, next) => {
  req.requestId = req.header("x-request-id") || uuidv4();
  res.setHeader("x-request-id", req.requestId);
  next();
});

app.use(morgan("dev"));

// Redis Rate Limiting Middleware
const limiter = rateLimit({
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
  }),
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: "Too many requests, please try again later." },
  },
});
app.use(limiter);

// Whitelisted Public Endpoints
const publicPaths = [
  "/health",
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/refresh",
];

// JWT Decryption & Verification Middleware
const authMiddleware = (req, res, next) => {
  const isPublic = publicPaths.some((p) => req.path.startsWith(p));
  if (isPublic) {
    return next();
  }

  const authHeader = req.headers["authorization"];
  if (!authHeader) {
    return res.status(401).json({
      success: false,
      error: { message: "Access token is missing" },
    });
  }

  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return res.status(401).json({
      success: false,
      error: { message: "Malformed authorization token" },
    });
  }

  const token = parts[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = decoded; // { userId, role }
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: { message: "Invalid or expired access token" },
    });
  }
};

app.use(authMiddleware);

// Downstream Service Registry
const SERVICE_REGISTRY = {
  auth: process.env.AUTH_SERVICE_URL || "http://auth-service:4001",
  user: process.env.USER_SERVICE_URL || "http://user-service:4002",
  post: process.env.POST_SERVICE_URL || "http://post-service:4003",
  story: process.env.STORY_SERVICE_URL || "http://story-service:4004",
  media: process.env.MEDIA_SERVICE_URL || "http://media-service:4005",
  moderation: process.env.MODERATION_SERVICE_URL || "http://moderation-service:4006",
  engagement: process.env.ENGAGEMENT_SERVICE_URL || "http://engagement-service:4007",
  feed: process.env.FEED_SERVICE_URL || "http://feed-service:4008",
  notification: process.env.NOTIFICATION_SERVICE_URL || "http://notification-service:4009",
  search: process.env.SEARCH_SERVICE_URL || "http://search-service:4010",
};

// Helper proxy generator: Strips prefix and forwards trace details
const makeProxy = (pathPrefix, targetUrl) => {
  return createProxyMiddleware({
    target: targetUrl,
    changeOrigin: true,
    pathRewrite: {
      [`^${pathPrefix}`]: "", // Strip the path prefix, e.g. /api/users/me -> /me
    },
    on: {
      proxyReq: (proxyReq, req) => {
        // Forward userId header if verified
        if (req.user && req.user.userId) {
          proxyReq.setHeader("x-user-id", req.user.userId);
        }
        // Forward requestId header for trace verification
        if (req.requestId) {
          proxyReq.setHeader("x-request-id", req.requestId);
        }
      },
      proxyErr: (err, req, res) => {
        console.error(`[api-gateway] Proxy error routing ${req.method} ${req.url}:`, err.message);
        res.status(502).json({
          success: false,
          error: { message: "Bad Gateway - service unavailable" },
        });
      },
    },
  });
};

// Map microservice routes to downstream proxies
app.use("/api/auth", makeProxy("/api/auth", SERVICE_REGISTRY.auth));
app.use("/api/users", makeProxy("/api/users", SERVICE_REGISTRY.user));
app.use("/api/posts", makeProxy("/api/posts", SERVICE_REGISTRY.post));
app.use("/api/stories", makeProxy("/api/stories", SERVICE_REGISTRY.story));
app.use("/api/media", makeProxy("/api/media", SERVICE_REGISTRY.media));
app.use("/api/moderation", makeProxy("/api/moderation", SERVICE_REGISTRY.moderation));
app.use("/api/engagement", makeProxy("/api/engagement", SERVICE_REGISTRY.engagement));
app.use("/api/feeds", makeProxy("/api/feeds", SERVICE_REGISTRY.feed));
app.use("/api/notifications", makeProxy("/api/notifications", SERVICE_REGISTRY.notification));
app.use("/api/search", makeProxy("/api/search", SERVICE_REGISTRY.search));

app.get("/health", (req, res) => {
  res.status(200).json({
    service: "api-gateway",
    status: "ok",
    registry: Object.keys(SERVICE_REGISTRY),
    timestamp: new Date().toISOString(),
  });
});

// Fallback Route Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { message: `Route not found: ${req.method} ${req.path}` },
  });
});

app.listen(PORT, () => {
  console.log(`[api-gateway] listening on port ${PORT}`);
});
