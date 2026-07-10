const mongoose = require("mongoose");

/**
 * Connects to MongoDB with connection-retry behavior and event listeners.
 * Employs connection loggers to track database state at start time.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb://mongo:27017/engagement_db";

  mongoose.connection.on("connected", () => {
    console.log("[engagement-service] MongoDB connected:", uri);
  });

  mongoose.connection.on("error", (err) => {
    console.error("[engagement-service] MongoDB connection error:", err.message);
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
}

module.exports = { connectDB };
