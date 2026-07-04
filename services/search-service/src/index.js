/*
 * search-service
 * Placeholder entrypoint for Phase 2 (Docker Setup).
 * Business logic, routes, and events are added in this dedicated phase later.
 */
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

const app = express();
const PORT = process.env.PORT || 4010;

app.use(helmet());
app.use(cors());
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

app.listen(PORT, () => {
  console.log("[search-service] listening on port " + PORT);
});
