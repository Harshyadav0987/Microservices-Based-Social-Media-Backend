const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const { connectDB } = require("./config/db");
const { connectRedis } = require("./config/redis");
const { connectRabbitMQ } = require("./config/rabbitmq");
const { startPostSyncConsumer } = require("./events/consumers/postSyncConsumer");
const { startFollowSyncConsumer } = require("./events/consumers/followSyncConsumer");
const feedRoutes = require("./routes/feedRoutes");
const requestIdMiddleware = require("./middlewares/requestId");
const errorHandler = require("./middlewares/errorHandler");

const PORT = process.env.PORT || 4008;

async function start() {
  // Fail-fast infrastructure connection checks
  await connectDB();
  connectRedis(); // ioredis connects asynchronously
  await connectRabbitMQ();
  
  // Launch event synchronization consumers
  await startPostSyncConsumer();
  await startFollowSyncConsumer();

  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(requestIdMiddleware);
  app.use(morgan("dev"));
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.status(200).json({
      service: "feed-service",
      status: "ok",
      dbName: "feed_db",
      redisStatus: "ready",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/", feedRoutes);

  // Central error handling
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`[feed-service] listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("[feed-service] Fatal startup error:", err);
  process.exit(1);
});
