const { getChannel } = require("../../config/rabbitmq");
const { getRedisClient } = require("../../config/redis");
const FeedRepository = require("../../repositories/FeedRepository");

const QUEUE = "feed-service.follow-sync.q";
const DLQ = "feed-service.follow-sync.dlq";
const MAX_RETRIES = 5;
const MAX_FEED_SIZE = 1000;

async function startFollowSyncConsumer() {
  const channel = getChannel();
  const redis = getRedisClient();

  await channel.prefetch(10);

  channel.consume(QUEUE, async (msg) => {
    if (!msg) return;

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch (err) {
      console.error("[feed-service] Malformed follow event, routing to DLQ:", err.message);
      channel.sendToQueue(DLQ, msg.content, { persistent: true });
      channel.ack(msg);
      return;
    }

    const routingKey = msg.fields?.routingKey || "";
    console.log(`[feed-service] Consumed follow event: ${routingKey}`);

    try {
      if (routingKey === "user.followed") {
        const { followerId, followingId } = payload;

        // 1. Save relationship locally in Mongo FollowMeta
        await FeedRepository.saveFollow(followerId, followingId);

        // 2. Timeline Backfill: retrieve the followed user's last 20 posts and add to follower's ZSET
        const recentPosts = await FeedRepository.getRecentPostsByAuthor(followingId, 20);
        if (recentPosts.length > 0) {
          const feedKey = `feed:user:${followerId}`;
          const pipeline = redis.pipeline();
          for (const post of recentPosts) {
            const score = new Date(post.createdAt).getTime();
            pipeline.zadd(feedKey, score, post._id);
          }
          // Cap feed sizes
          pipeline.zremrangebyrank(feedKey, 0, -(MAX_FEED_SIZE + 1));
          await pipeline.exec();
          console.log(
            `[feed-service] Backfilled feed: user ${followerId} received ${recentPosts.length} posts from user ${followingId}`
          );
        }
      } 
      
      else if (routingKey === "user.unfollowed") {
        const { followerId, followingId } = payload;

        // 1. Purge follow relationship locally
        await FeedRepository.deleteFollow(followerId, followingId);

        // 2. Timeline Purge: retrieve posts from unfollowed user and delete from ZSET
        const postsToPurge = await FeedRepository.getRecentPostsByAuthor(followingId, 100);
        if (postsToPurge.length > 0) {
          const feedKey = `feed:user:${followerId}`;
          const pipeline = redis.pipeline();
          for (const post of postsToPurge) {
            pipeline.zrem(feedKey, post._id);
          }
          await pipeline.exec();
          console.log(
            `[feed-service] Purged feed: scrubbed ${postsToPurge.length} posts of user ${followingId} from user ${followerId}'s feed`
          );
        }
      }

      channel.ack(msg);
    } catch (err) {
      console.error(`[feed-service] Error processing follow event (${routingKey}):`, err.message);

      const deathCount = getDeathCount(msg);
      if (deathCount >= MAX_RETRIES) {
        console.error(`[feed-service] Max retries reached for follow event - routing to DLQ`);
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

module.exports = { startFollowSyncConsumer };
