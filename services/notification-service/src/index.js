const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const { connectDB } = require("./config/db");
const { connectRabbitMQ } = require("./config/rabbitmq");
const { startNotificationConsumer } = require("./events/consumers/notificationConsumer");
const notificationRoutes = require("./routes/notificationRoutes");
const requestIdMiddleware = require("./middlewares/requestId");
const errorHandler = require("./middlewares/errorHandler");

const PORT = process.env.PORT || 4009;

async function start() {
  // Fail-fast infrastructure verification
  await connectDB();
  await connectRabbitMQ();
  await startNotificationConsumer();

  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(requestIdMiddleware);
  app.use(morgan("dev"));
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.status(200).json({
      service: "notification-service",
      status: "ok",
      dbName: "notification_db",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/", notificationRoutes);

  // Mount central error handler last
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`[notification-service] listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("[notification-service] Fatal startup error:", err);
  process.exit(1);
});
