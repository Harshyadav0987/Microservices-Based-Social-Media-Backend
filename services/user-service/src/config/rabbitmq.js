const amqp = require("amqplib");

let channel = null;

/**
 * Why retry here even though docker-compose already waits for RabbitMQ's
 * healthcheck: a healthcheck passing means the BROKER is up, but there's
 * still a small window where the TCP listener or vhost isn't 100% ready
 * for new connections yet. A short retry loop makes the service resilient
 * to that startup race instead of crash-looping on the very first attempt.
 */
async function connectRabbitMQ({ retries = 10, delayMs = 3000 } = {}) {
  const url = process.env.RABBITMQ_URL || "amqp://admin:admin123@rabbitmq:5672";

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const connection = await amqp.connect(url);
      channel = await connection.createChannel();

      connection.on("close", () => {
        console.error("[user-service] RabbitMQ connection closed unexpectedly");
      });

      console.log("[user-service] RabbitMQ connected");
      return channel;
    } catch (err) {
      console.warn(
        `[user-service] RabbitMQ connect attempt ${attempt}/${retries} failed: ${err.message}`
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
