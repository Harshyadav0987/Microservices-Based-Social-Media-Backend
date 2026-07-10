const amqp = require("amqplib");

let channel = null;

/**
 * Handles RabbitMQ connection setup with retry logic.
 * Resilient to startup race conditions where the broker container is booted
 * but the port isn't fully ready to accept sockets yet.
 */
async function connectRabbitMQ({ retries = 10, delayMs = 3000 } = {}) {
  const url = process.env.RABBITMQ_URL || "amqp://admin:admin123@rabbitmq:5672";

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const connection = await amqp.connect(url);
      channel = await connection.createChannel();

      connection.on("close", () => {
        console.error("[notification-service] RabbitMQ connection closed unexpectedly");
      });

      console.log("[notification-service] RabbitMQ connected");
      return channel;
    } catch (err) {
      console.warn(
        `[notification-service] RabbitMQ connect attempt ${attempt}/${retries} failed: ${err.message}`
      );
      if (attempt === retries) throw err;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

function getChannel() {
  if (!channel) {
    throw new Error("RabbitMQ channel not initialized - call connectRabbitMQ() first");
  }
  return channel;
}

module.exports = { connectRabbitMQ, getChannel };
