const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const { connectDB } = require("./config/db");
const { connectRabbitMQ } = require("./config/rabbitmq");
const { startModerationDecisionConsumer } = require("./events/consumers/moderationDecisionConsumer");
const postRoutes = require("./routes/postRoutes");
const requestIdMiddleware = require("./middlewares/requestId");
const errorHandler = require("./middlewares/errorHandler");

const PORT = process.env.PORT || 4003;

async function start() {
  // Fail-fast infrastructure verification: do not handle requests if the DB or Broker are down
  await connectDB();
  await connectRabbitMQ();
  await startModerationDecisionConsumer();

  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(requestIdMiddleware);
  app.use(morgan("dev"));
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.status(200).json({
      service: "post-service",
      status: "ok",
      dbName: "post_db",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/", postRoutes);

  // Error handling middleware must be registered last
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`[post-service] listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("[post-service] Fatal startup error:", err);
  process.exit(1);
});
