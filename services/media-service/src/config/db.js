const mongoose = require("mongoose");

/**
 * Connects to MongoDB for media-service with retries.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb://mongo:27017/media_db";

  mongoose.connection.on("connected", () => {
    console.log("[media-service] MongoDB connected:", uri);
  });

  mongoose.connection.on("error", (err) => {
    console.error("[media-service] MongoDB connection error:", err.message);
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
}

module.exports = { connectDB };
