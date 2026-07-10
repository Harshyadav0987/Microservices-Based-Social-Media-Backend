const { getChannel } = require("../../config/rabbitmq");
const SearchRepository = require("../../repositories/SearchRepository");

const QUEUE = "search-service.post-sync.q";
const DLQ = "search-service.post-sync.dlq";
const MAX_RETRIES = 5;

async function startPostSyncConsumer() {
  const channel = getChannel();
  await channel.prefetch(10);

  channel.consume(QUEUE, async (msg) => {
    if (!msg) return;

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch (err) {
      console.error("[search-service] Malformed post event, routing to DLQ:", err.message);
      channel.sendToQueue(DLQ, msg.content, { persistent: true });
      channel.ack(msg);
      return;
    }

    const routingKey = msg.fields?.routingKey || "";
    console.log(`[search-service] Consumed post event: ${routingKey}`);

    try {
      if (routingKey === "content.post.created") {
        const { _id, userId, content, mediaUrl, mediaType, createdAt, moderationStatus } = payload;
        await SearchRepository.savePost({
          _id,
          userId,
          content,
          mediaUrl,
          mediaType,
          isApproved: moderationStatus === "APPROVED",
          createdAt: new Date(createdAt),
        });
      } 
      
      else if (routingKey === "content.post.updated") {
        const { _id, content, mediaUrl, mediaType } = payload;
        await SearchRepository.savePost({
          _id,
          content,
          mediaUrl,
          mediaType,
        });
      } 
      
      else if (routingKey === "content.post.deleted") {
        const { postId } = payload;
        await SearchRepository.deletePost(postId);
      } 
      
      else if (routingKey === "moderation.post.approved") {
        const { postId } = payload;

        // Fetch post from search_db replica
        const post = await SearchRepository.findById(postId);
        if (!post) {
          throw new Error(`Post ${postId} not found for approval search synchronization`);
        }

        post.isApproved = true;
        await SearchRepository.savePost(post);
        console.log(`[search-service] Post ${postId} marked as approved and searchable`);
      } 
      
      else if (routingKey === "moderation.post.rejected" || routingKey === "moderation.post.flagged") {
        const { postId } = payload;
        // Purge non-approved content from search index
        await SearchRepository.deletePost(postId);
      }

      channel.ack(msg);
    } catch (err) {
      console.error(`[search-service] Error processing post event (${routingKey}):`, err.message);

      const deathCount = getDeathCount(msg);
      if (deathCount >= MAX_RETRIES) {
        console.error("[search-service] Max retries reached - routing to DLQ");
        channel.sendToQueue(DLQ, msg.content, { persistent: true });
        channel.ack(msg);
      } else {
        channel.nack(msg, false, false);
      }
    }
  });

  console.log(`[search-service] Consuming ${QUEUE}`);
}

function getDeathCount(msg) {
  const xDeath = msg.properties?.headers?.["x-death"];
  if (!xDeath || !Array.isArray(xDeath)) return 0;
  return xDeath.reduce((sum, entry) => sum + (entry.count || 0), 0);
}

module.exports = { startPostSyncConsumer };
