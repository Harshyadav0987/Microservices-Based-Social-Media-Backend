/*
 * notification-service
 * Placeholder entrypoint for Phase 2 (Docker Setup).
 * Business logic, routes, and events are added in this dedicated phase later.
 */
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const app = express();
const PORT = process.env.PORT || 4009;

app.use(helmet());
app.use(cors());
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

app.listen(PORT, () => {
  console.log("[notification-service] listening on port " + PORT);
});
