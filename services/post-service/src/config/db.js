const mongoose = require("mongoose");

/**
 * Connects to MongoDB with connection-retry behavior and event listeners.
 * Employs connection logs and structured error catching to fail fast
 * if the database is unreachable on startup.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb://mongo:27017/post_db";

  mongoose.connection.on("connected", () => {
    console.log("[post-service] MongoDB connected:", uri);
  });

  mongoose.connection.on("error", (err) => {
    console.error("[post-service] MongoDB connection error:", err.message);
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
}

module.exports = { connectDB };
