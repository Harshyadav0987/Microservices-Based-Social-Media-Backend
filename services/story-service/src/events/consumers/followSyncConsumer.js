const { getChannel } = require("../../config/rabbitmq");
const StoryRepository = require("../../repositories/StoryRepository");

const QUEUE = "story-service.follow-sync.q";
const DLQ = "story-service.follow-sync.dlq";
const MAX_RETRIES = 5;

async function startFollowSyncConsumer() {
  const channel = getChannel();
  await channel.prefetch(10);

  channel.consume(QUEUE, async (msg) => {
    if (!msg) return;

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch (err) {
      console.error("[story-service] Malformed follow event, routing to DLQ:", err.message);
      channel.sendToQueue(DLQ, msg.content, { persistent: true });
      channel.ack(msg);
      return;
    }

    const routingKey = msg.fields?.routingKey || "";
    console.log(`[story-service] Consumed follow event: ${routingKey}`);

    try {
      const { followerId, followingId } = payload;

      if (routingKey === "user.followed") {
        await StoryRepository.saveFollow(followerId, followingId);
        console.log(`[story-service] FollowMeta synced: ${followerId} -> ${followingId}`);
      } 
      
      else if (routingKey === "user.unfollowed") {
        await StoryRepository.deleteFollow(followerId, followingId);
        console.log(`[story-service] FollowMeta scrubbed: ${followerId} -x> ${followingId}`);
      }

      channel.ack(msg);
    } catch (err) {
      console.error(`[story-service] Error processing follow event (${routingKey}):`, err.message);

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

module.exports = { startFollowSyncConsumer };
