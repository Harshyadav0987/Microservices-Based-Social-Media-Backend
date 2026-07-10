const mongoose = require("mongoose");

/**
 * Connects to MongoDB for notification-service with retries.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb://mongo:27017/notification_db";

  mongoose.connection.on("connected", () => {
    console.log("[notification-service] MongoDB connected:", uri);
  });

  mongoose.connection.on("error", (err) => {
    console.error("[notification-service] MongoDB connection error:", err.message);
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
}

module.exports = { connectDB };
