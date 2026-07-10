const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const { connectDB } = require("./config/db");
const { connectRabbitMQ } = require("./config/rabbitmq");
const { startPostSyncConsumer } = require("./events/consumers/postSyncConsumer");
const engagementRoutes = require("./routes/engagementRoutes");
const requestIdMiddleware = require("./middlewares/requestId");
const errorHandler = require("./middlewares/errorHandler");

const PORT = process.env.PORT || 4007;

async function start() {
  // Fail-fast on crucial service infrastructure dependencies
  await connectDB();
  await connectRabbitMQ();
  await startPostSyncConsumer();

  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(requestIdMiddleware);
  app.use(morgan("dev"));
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.status(200).json({
      service: "engagement-service",
      status: "ok",
      dbName: "engagement_db",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/", engagementRoutes);

  // Mount error-formatting handler last
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`[engagement-service] listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("[engagement-service] Fatal startup error:", err);
  process.exit(1);
});
