const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const { connectDB } = require("./config/db");
const { connectRabbitMQ } = require("./config/rabbitmq");
const authRoutes = require("./routes/authRoutes");
const requestIdMiddleware = require("./middlewares/requestId");
const errorHandler = require("./middlewares/errorHandler");

const PORT = process.env.PORT || 4001;

async function start() {
  await connectDB();
  await connectRabbitMQ();

  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(requestIdMiddleware);
  app.use(morgan("dev"));
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.status(200).json({ service: "auth-service", status: "ok" });
  });

  app.use("/", authRoutes);

  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`[auth-service] listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("[auth-service] Fatal startup error:", err);
  process.exit(1);
});
