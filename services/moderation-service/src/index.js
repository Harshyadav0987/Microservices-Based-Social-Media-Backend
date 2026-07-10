const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const { connectDB } = require("./config/db");
const { connectRabbitMQ } = require("./config/rabbitmq");
const { startContentCreatedConsumer } = require("./events/consumers/contentCreatedConsumer");
const moderationRoutes = require("./routes/moderationRoutes");
const requestIdMiddleware = require("./middlewares/requestId");
const errorHandler = require("./middlewares/errorHandler");

const PORT = process.env.PORT || 4006;

async function start() {
  // Fail-fast infrastructure connection checks
  await connectDB();
  await connectRabbitMQ();
  await startContentCreatedConsumer();

  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(requestIdMiddleware);
  app.use(morgan("dev"));
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.status(200).json({
      service: "moderation-service",
      status: "ok",
      dbName: "moderation_db",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/", moderationRoutes);

  // Central error handling
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`[moderation-service] listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("[moderation-service] Fatal startup error:", err);
  process.exit(1);
});
