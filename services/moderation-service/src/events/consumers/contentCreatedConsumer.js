const { getChannel } = require("../../config/rabbitmq");
const ModerationService = require("../../services/ModerationService");

const QUEUE = "moderation.content-created.q";
const DLQ = "moderation.content-created.dlq";
const MAX_RETRIES = 5;

async function startContentCreatedConsumer() {
  const channel = getChannel();
  await channel.prefetch(10);

  channel.consume(QUEUE, async (msg) => {
    if (!msg) return;

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch (err) {
      console.error("[moderation-service] Malformed message, routing to DLQ:", err.message);
      channel.sendToQueue(DLQ, msg.content, { persistent: true });
      channel.ack(msg);
      return;
    }

    const routingKey = msg.fields?.routingKey || "";
    console.log(`[moderation-service] Consumed content event: ${routingKey}`);

    try {
      // Route based on type of content
      if (routingKey.startsWith("content.post.")) {
        const { _id, userId, content, mediaUrl, mediaType } = payload;
        
        // Audit Post
        await ModerationService.moderateContent(
          _id,
          "POST",
          userId,
          content,
          mediaUrl,
          mediaType
        );
      } 
      
      else if (routingKey.startsWith("content.story.")) {
        const { _id, userId, content, mediaUrl, mediaType } = payload;

        // Audit Story
        await ModerationService.moderateContent(
          _id,
          "STORY",
          userId,
          content,
          mediaUrl,
          mediaType
        );
      }

      channel.ack(msg);
    } catch (err) {
      console.error(`[moderation-service] Error auditing content event (${routingKey}):`, err.message);

      const deathCount = getDeathCount(msg);
      if (deathCount >= MAX_RETRIES) {
        console.error("[moderation-service] Max retries reached - routing to DLQ");
        channel.sendToQueue(DLQ, msg.content, { persistent: true });
        channel.ack(msg);
      } else {
        channel.nack(msg, false, false);
      }
    }
  });

  console.log(`[moderation-service] Consuming ${QUEUE}`);
}

function getDeathCount(msg) {
  const xDeath = msg.properties?.headers?.["x-death"];
  if (!xDeath || !Array.isArray(xDeath)) return 0;
  return xDeath.reduce((sum, entry) => sum + (entry.count || 0), 0);
}

module.exports = { startContentCreatedConsumer };
