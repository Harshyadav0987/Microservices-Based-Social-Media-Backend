const { getChannel } = require("../../config/rabbitmq");

const EXCHANGE = "moderation.events";

/**
 * Publishes a content moderation audit decision to RabbitMQ.
 * Routing Key: moderation.<contentType>.<status> (e.g. moderation.post.approved)
 */
async function publishModerationDecision({ contentId, contentType, userId, status }) {
  const channel = getChannel();

  const routingKey = `moderation.${contentType.toLowerCase()}.${status.toLowerCase()}`;

  const payload = {
    postId: contentId, // Post service expects 'postId' in the payload
    userId,
    status: status.toUpperCase(),
  };

  channel.publish(
    EXCHANGE,
    routingKey,
    Buffer.from(JSON.stringify(payload)),
    { persistent: true, contentType: "application/json" }
  );

  console.log(`[moderation-service] Published event to ${EXCHANGE} -> ${routingKey}:`, payload);
}

module.exports = {
  publishModerationDecision,
};
