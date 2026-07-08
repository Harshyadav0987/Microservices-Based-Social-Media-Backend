const mongoose = require("mongoose");

/**
 * Why a dedicated connectDB module instead of connecting inline in index.js:
 * every service needs identical connection-retry behavior (Mongo container
 * might still be finishing startup even though docker-compose's healthcheck
 * passed), so this is isolated here to keep index.js focused on wiring, not
 * infrastructure plumbing.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb://mongo:27017/user_db";

  mongoose.connection.on("connected", () => {
    console.log("[user-service] MongoDB connected:", uri);
  });

  mongoose.connection.on("error", (err) => {
    console.error("[user-service] MongoDB connection error:", err.message);
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
}

module.exports = { connectDB };
