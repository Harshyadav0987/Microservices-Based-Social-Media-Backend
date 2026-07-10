const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");

const { connectDB } = require("./config/db");
const { connectRabbitMQ } = require("./config/rabbitmq");
const mediaRoutes = require("./routes/mediaRoutes");
const requestIdMiddleware = require("./middlewares/requestId");
const errorHandler = require("./middlewares/errorHandler");

const PORT = process.env.PORT || 4005;

async function start() {
  // Fail-fast infrastructure connection checks
  await connectDB();
  await connectRabbitMQ();

  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(requestIdMiddleware);
  app.use(morgan("dev"));
  app.use(express.json());

  // Static files server to host uploaded files when Cloudinary is not configured
  app.use("/uploads", express.static(path.join(__dirname, "../public/uploads")));

  app.get("/health", (req, res) => {
    res.status(200).json({
      service: "media-service",
      status: "ok",
      dbName: "media_db",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/", mediaRoutes);

  // Central error handling
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`[media-service] listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("[media-service] Fatal startup error:", err);
  process.exit(1);
});
