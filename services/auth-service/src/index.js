/*
 * auth-service
 * Placeholder entrypoint for Phase 2 (Docker Setup).
 * Business logic, routes, and events are added in this dedicated phase later.
 */
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const app = express();
const PORT = process.env.PORT || 4001;

app.use(helmet());
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({
    service: "auth-service",
    status: "ok",
    dbName: "auth_db",
    timestamp: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log("[auth-service] listening on port " + PORT);
});
