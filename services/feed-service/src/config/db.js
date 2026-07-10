const mongoose = require("mongoose");

/**
 * Connects to MongoDB for feed-service with retries.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb://mongo:27017/feed_db";

  mongoose.connection.on("connected", () => {
    console.log("[feed-service] MongoDB connected:", uri);
  });

  mongoose.connection.on("error", (err) => {
    console.error("[feed-service] MongoDB connection error:", err.message);
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
}

module.exports = { connectDB };
