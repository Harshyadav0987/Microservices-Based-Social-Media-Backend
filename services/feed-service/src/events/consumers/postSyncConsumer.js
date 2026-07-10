const { getChannel } = require("../../config/rabbitmq");
const { getRedisClient } = require("../../config/redis");
const FeedRepository = require("../../repositories/FeedRepository");

const QUEUE = "feed-service.post-sync.q";
const DLQ = "feed-service.post-sync.dlq";
const MAX_RETRIES = 5;
const MAX_FEED_SIZE = 1000;

async function startPostSyncConsumer() {
  const channel = getChannel();
  const redis = getRedisClient();

  await channel.prefetch(10);

  channel.consume(QUEUE, async (msg) => {
    if (!msg) return;

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch (err) {
      console.error("[feed-service] Malformed post event, routing to DLQ:", err.message);
      channel.sendToQueue(DLQ, msg.content, { persistent: true });
      channel.ack(msg);
      return;
    }

    const routingKey = msg.fields?.routingKey || "";
    console.log(`[feed-service] Consumed post event: ${routingKey}`);

    try {
      if (routingKey === "content.post.created") {
        const { _id, userId, content, mediaUrl, mediaType, createdAt, moderationStatus } = payload;
        await FeedRepository.savePost({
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
        // Upsert contents while preserving creation metadata
        await FeedRepository.savePost({
          _id,
          content,
          mediaUrl,
          mediaType,
        });
      } 
      
      else if (routingKey === "content.post.deleted") {
        const { postId } = payload;
        
        // 1. Fetch post metadata to find the author ID
        const post = await FeedRepository.findPostsByIds([postId]);
        if (post && post.length > 0) {
          const authorId = post[0].userId;

          // 2. Delete post locally from Mongo
          await FeedRepository.deletePost(postId);

          // 3. Remove post from author's own feed
          await redis.zrem(`feed:user:${authorId}`, postId);

          // 4. Look up followers and remove post from their ZSETs
          const followers = await FeedRepository.getFollowers(authorId);
          const pipeline = redis.pipeline();
          for (const followerId of followers) {
            pipeline.zrem(`feed:user:${followerId}`, postId);
          }
          await pipeline.exec();
          console.log(`[feed-service] Fan-Out-on-Delete: Purged post ${postId} from ${followers.length} feeds`);
        }
      } 
      
      else if (routingKey === "moderation.post.approved") {
        const { postId, userId } = payload;

        // 1. Retrieve the post from Mongo replica
        const posts = await FeedRepository.findPostsByIds([postId]);
        if (!posts || posts.length === 0) {
          throw new Error(`Post ${postId} not found for approval synchronization`);
        }
        const post = posts[0];

          // 2. Flag as approved in local MongoDB
          post.isApproved = true;
          await FeedRepository.savePost(post);

          const score = new Date(post.createdAt).getTime();

          // 3. Fan-out to author's own feed
          const authorFeedKey = `feed:user:${userId}`;
          await redis.zadd(authorFeedKey, score, postId);
          await redis.zremrangebyrank(authorFeedKey, 0, -(MAX_FEED_SIZE + 1));

          // 4. Look up followers and fan-out
          const followers = await FeedRepository.getFollowers(userId);
          const pipeline = redis.pipeline();
          for (const followerId of followers) {
            const feedKey = `feed:user:${followerId}`;
            pipeline.zadd(feedKey, score, postId);
            // Cap ZSET to top newest items
            pipeline.zremrangebyrank(feedKey, 0, -(MAX_FEED_SIZE + 1));
          }
          await pipeline.exec();
          console.log(`[feed-service] Fan-Out-on-Write: Appended post ${postId} to ${followers.length} feeds`);
      } 
      
      else if (routingKey === "moderation.post.rejected" || routingKey === "moderation.post.flagged") {
        const { postId, userId } = payload;
        
        // Remove post from local Mongo replica cache
        await FeedRepository.deletePost(postId);

        // Scrub post ID from feeds if it was previously pushed
        await redis.zrem(`feed:user:${userId}`, postId);

        const followers = await FeedRepository.getFollowers(userId);
        const pipeline = redis.pipeline();
        for (const followerId of followers) {
          pipeline.zrem(`feed:user:${followerId}`, postId);
        }
        await pipeline.exec();
      }

      channel.ack(msg);
    } catch (err) {
      console.error(`[feed-service] Error processing post event (${routingKey}):`, err.message);

      const deathCount = getDeathCount(msg);
      if (deathCount >= MAX_RETRIES) {
        console.error(`[feed-service] Max retries reached for post event - routing to DLQ`);
        channel.sendToQueue(DLQ, msg.content, { persistent: true });
        channel.ack(msg);
      } else {
        channel.nack(msg, false, false);
      }
    }
  });

  console.log(`[feed-service] Consuming ${QUEUE}`);
}

function getDeathCount(msg) {
  const xDeath = msg.properties?.headers?.["x-death"];
  if (!xDeath || !Array.isArray(xDeath)) return 0;
  return xDeath.reduce((sum, entry) => sum + (entry.count || 0), 0);
}

module.exports = { startPostSyncConsumer };
