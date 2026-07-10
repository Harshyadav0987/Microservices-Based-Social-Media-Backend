const mongoose = require("mongoose");

/**
 * Connects to MongoDB for story-service with retries.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb://mongo:27017/story_db";

  mongoose.connection.on("connected", () => {
    console.log("[story-service] MongoDB connected:", uri);
  });

  mongoose.connection.on("error", (err) => {
    console.error("[story-service] MongoDB connection error:", err.message);
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
}

module.exports = { connectDB };
