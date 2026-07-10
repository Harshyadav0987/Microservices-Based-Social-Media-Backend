const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb://mongo:27017/auth_db";

  mongoose.connection.on("connected", () => {
    console.log("[auth-service] MongoDB connected:", uri);
  });

  mongoose.connection.on("error", (err) => {
    console.error("[auth-service] MongoDB connection error:", err.message);
  });

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
}

module.exports = { connectDB };
