const { getChannel } = require("../../config/rabbitmq");
const EngagementRepository = require("../../repositories/EngagementRepository");

const QUEUE = "engagement-service.post-sync.q";
const DLQ = "engagement-service.post-sync.dlq";
const MAX_RETRIES = 5;

/**
 * Consumes post creation, deletion, and moderation decision events.
 * Automatically synchronizes a local replica metadata collection ('postmetas')
 * to enforce cache consistency and trigger cascading deletes on post deletions.
 */
async function startPostSyncConsumer() {
  const channel = getChannel();
  await channel.prefetch(10);

  channel.consume(QUEUE, async (msg) => {
    if (!msg) return;

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch (err) {
      console.error("[engagement-service] Malformed post sync message, sending to DLQ:", err.message);
      channel.sendToQueue(DLQ, msg.content, { persistent: true });
      channel.ack(msg);
      return;
    }

    const routingKey = msg.fields?.routingKey || "";
    console.log(`[engagement-service] Consumed event: ${routingKey}`);

    try {
      if (routingKey === "content.post.created") {
        const { postId, userId } = payload;
        await EngagementRepository.savePostMeta(postId, userId);
        console.log(`[engagement-service] Synced new PostMeta: ${postId} (Author: ${userId})`);
      } 
      
      else if (routingKey === "content.post.deleted") {
        const { postId } = payload;
        // Cascade delete likes and comments of this post, then delete post meta
        const cleanup = await EngagementRepository.deletePostLikesAndComments(postId);
        await EngagementRepository.deletePostMeta(postId);
        console.log(
          `[engagement-service] Post ${postId} deleted. Cascaded cleanup: ${cleanup.likesDeleted} likes, ${cleanup.commentsDeleted} comments removed.`
        );
      } 
      
      else if (routingKey.startsWith("moderation.post.")) {
        const { postId } = payload;
        const isApproved = routingKey.endsWith(".approved");
        await EngagementRepository.updatePostMetaStatus(postId, isApproved);
        console.log(`[engagement-service] Synced PostMeta status for ${postId}: Approved = ${isApproved}`);
      }

      channel.ack(msg);
    } catch (err) {
      console.error(`[engagement-service] Failed to sync post event (${routingKey}):`, err.message);

      const deathCount = getDeathCount(msg);

      if (deathCount >= MAX_RETRIES) {
        console.error(
          `[engagement-service] Max retries reached for post sync event (${routingKey}) - routing to DLQ`
        );
        channel.sendToQueue(DLQ, msg.content, { persistent: true });
        channel.ack(msg);
      } else {
        channel.nack(msg, false, false);
      }
    }
  });

  console.log(`[engagement-service] Consuming ${QUEUE}`);
}

function getDeathCount(msg) {
  const xDeath = msg.properties?.headers?.["x-death"];
  if (!xDeath || !Array.isArray(xDeath)) return 0;
  return xDeath.reduce((sum, entry) => sum + (entry.count || 0), 0);
}

module.exports = { startPostSyncConsumer };
