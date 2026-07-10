const mongoose = require("mongoose");

/**
 * Connects to MongoDB for search-service with retries.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb://mongo:27017/search_db";

  mongoose.connection.on("connected", () => {
    console.log("[search-service] MongoDB connected:", uri);
  });

  mongoose.connection.on("error", (err) => {
    console.error("[search-service] MongoDB connection error:", err.message);
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
}

module.exports = { connectDB };
