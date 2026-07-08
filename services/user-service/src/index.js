const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const { connectDB } = require("./config/db");
const { connectRabbitMQ } = require("./config/rabbitmq");
const { startUserRegisteredConsumer } = require("./events/consumers/userRegisteredConsumer");
const userRoutes = require("./routes/userRoutes");
const requestIdMiddleware = require("./middlewares/requestId");
const errorHandler = require("./middlewares/errorHandler");

const PORT = process.env.PORT || 4002;

async function start() {
  // Fail fast and loud if infrastructure isn't reachable - a service that
  // silently starts without a working DB/broker connection just defers
  // the crash to the first real request, which is much harder to debug.
  await connectDB();
  await connectRabbitMQ();
  await startUserRegisteredConsumer();

  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(requestIdMiddleware);
  app.use(morgan("dev"));
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.status(200).json({ service: "user-service", status: "ok" });
  });

  app.use("/", userRoutes);

  // Must be registered LAST - Express only treats a 4-arg middleware as
  // an error handler, and it only receives errors from routes registered
  // before it.
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`[user-service] listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("[user-service] Fatal startup error:", err);
  process.exit(1);
});
