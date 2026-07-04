/*
 * user-service
 * Placeholder entrypoint for Phase 2 (Docker Setup).
 * Business logic, routes, and events are added in this dedicated phase later.
 */
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const app = express();
const PORT = process.env.PORT || 4002;

app.use(helmet());
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({
    service: "user-service",
    status: "ok",
    dbName: "user_db",
    timestamp: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log("[user-service] listening on port " + PORT);
});
