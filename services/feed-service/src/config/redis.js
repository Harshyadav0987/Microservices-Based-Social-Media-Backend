const Redis = require("ioredis");

let redisClient = null;

function connectRedis() {
  const url = process.env.REDIS_URL || "redis://redis:6379";

  redisClient = new Redis(url, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
  });

  redisClient.on("connect", () => {
    console.log(`[feed-service] Redis connecting to: ${url}`);
  });

  redisClient.on("ready", () => {
    console.log("[feed-service] Redis connected and ready");
  });

  redisClient.on("error", (err) => {
    console.error("[feed-service] Redis connection error:", err.message);
  });

  return redisClient;
}

function getRedisClient() {
  if (!redisClient) {
    throw new Error("Redis client not initialized - call connectRedis() first");
  }
  return redisClient;
}

module.exports = { connectRedis, getRedisClient };
