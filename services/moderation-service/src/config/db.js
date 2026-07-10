const mongoose = require("mongoose");

/**
 * Connects to MongoDB for moderation-service with retries.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb://mongo:27017/moderation_db";

  mongoose.connection.on("connected", () => {
    console.log("[moderation-service] MongoDB connected:", uri);
  });

  mongoose.connection.on("error", (err) => {
    console.error("[moderation-service] MongoDB connection error:", err.message);
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
}

module.exports = { connectDB };
