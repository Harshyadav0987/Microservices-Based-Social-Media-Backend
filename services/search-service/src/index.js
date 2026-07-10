const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const { connectDB } = require("./config/db");
const { connectRabbitMQ } = require("./config/rabbitmq");
const { startPostSyncConsumer } = require("./events/consumers/postSyncConsumer");
const searchRoutes = require("./routes/searchRoutes");
const requestIdMiddleware = require("./middlewares/requestId");
const errorHandler = require("./middlewares/errorHandler");

const PORT = process.env.PORT || 4010;

async function start() {
  // Fail-fast infrastructure connection checks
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
      service: "search-service",
      status: "ok",
      dbName: "search_db",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/", searchRoutes);

  // Central error handling
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`[search-service] listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("[search-service] Fatal startup error:", err);
  process.exit(1);
});
