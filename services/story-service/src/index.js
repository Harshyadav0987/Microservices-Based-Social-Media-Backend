const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const { connectDB } = require("./config/db");
const { connectRabbitMQ } = require("./config/rabbitmq");
const { startFollowSyncConsumer } = require("./events/consumers/followSyncConsumer");
const { startModerationDecisionConsumer } = require("./events/consumers/moderationDecisionConsumer");
const storyRoutes = require("./routes/storyRoutes");
const requestIdMiddleware = require("./middlewares/requestId");
const errorHandler = require("./middlewares/errorHandler");

const PORT = process.env.PORT || 4004;

async function start() {
  // Fail-fast infrastructure connection checks
  await connectDB();
  await connectRabbitMQ();
  await startFollowSyncConsumer();
  await startModerationDecisionConsumer();

  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(requestIdMiddleware);
  app.use(morgan("dev"));
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.status(200).json({
      service: "story-service",
      status: "ok",
      dbName: "story_db",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/", storyRoutes);

  // Central error handling
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`[story-service] listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("[story-service] Fatal startup error:", err);
  process.exit(1);
});
