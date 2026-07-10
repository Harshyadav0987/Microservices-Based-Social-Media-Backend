const { getChannel } = require("../../config/rabbitmq");
const StoryRepository = require("../../repositories/StoryRepository");

const QUEUE = "story-service.moderation-decision.q";
const DLQ = "story-service.moderation-decision.dlq";
const MAX_RETRIES = 5;

async function startModerationDecisionConsumer() {
  const channel = getChannel();
  await channel.prefetch(10);

  channel.consume(QUEUE, async (msg) => {
    if (!msg) return;

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch (err) {
      console.error("[story-service] Malformed moderation event, routing to DLQ:", err.message);
      channel.sendToQueue(DLQ, msg.content, { persistent: true });
      channel.ack(msg);
      return;
    }

    const routingKey = msg.fields?.routingKey || "";
    console.log(`[story-service] Consumed moderation event: ${routingKey}`);

    try {
      const { postId: storyId, status } = payload;

      // 1. Fetch story from database
      const story = await StoryRepository.findStoryById(storyId);
      if (!story) {
        throw new Error(`Story ${storyId} not found in database for moderation decision sync`);
      }

      // 2. Update status mapping
      story.moderationStatus = status.toUpperCase();
      story.updatedAt = new Date();

      await StoryRepository.saveStory(story);
      console.log(`[story-service] Story ${storyId} status synchronized to: ${status}`);

      channel.ack(msg);
    } catch (err) {
      console.error(`[story-service] Error processing moderation event (${routingKey}):`, err.message);

      const deathCount = getDeathCount(msg);
      if (deathCount >= MAX_RETRIES) {
        console.error("[story-service] Max retries reached - routing to DLQ");
        channel.sendToQueue(DLQ, msg.content, { persistent: true });
        channel.ack(msg);
      } else {
        channel.nack(msg, false, false);
      }
    }
  });

  console.log(`[story-service] Consuming ${QUEUE}`);
}

function getDeathCount(msg) {
  const xDeath = msg.properties?.headers?.["x-death"];
  if (!xDeath || !Array.isArray(xDeath)) return 0;
  return xDeath.reduce((sum, entry) => sum + (entry.count || 0), 0);
}

module.exports = { startModerationDecisionConsumer };
