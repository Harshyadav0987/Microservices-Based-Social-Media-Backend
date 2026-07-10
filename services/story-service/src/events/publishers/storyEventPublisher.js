const { getChannel } = require("../../config/rabbitmq");

const EXCHANGE = "content.events";

/**
 * Publishes a newly created story metadata event to RabbitMQ.
 * Routing Key: content.story.created
 */
async function publishStoryCreated({ _id, userId, content, mediaUrl, mediaType }) {
  const channel = getChannel();
  const routingKey = "content.story.created";

  const payload = {
    _id,
    userId,
    content,
    mediaUrl,
    mediaType,
  };

  channel.publish(
    EXCHANGE,
    routingKey,
    Buffer.from(JSON.stringify(payload)),
    { persistent: true, contentType: "application/json" }
  );

  console.log(`[story-service] Published event to ${EXCHANGE} -> ${routingKey}:`, payload);
}

module.exports = {
  publishStoryCreated,
};
