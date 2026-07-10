const { getRedisClient } = require("../config/redis");
const FeedRepository = require("../repositories/FeedRepository");

class FeedService {
  /**
   * Retrieves the chronological feed timeline for a user using score-based cursor pagination.
   * Score represents the post's creation timestamp in milliseconds.
   */
  async getFeed(userId, { limit = 20, cursor = null } = {}) {
    const redis = getRedisClient();
    const feedKey = `feed:user:${userId}`;

    // Exclusive score parsing for drift-free infinite scroll pagination
    const max = cursor ? `(${cursor}` : "+inf";
    const min = "-inf";

    // Query Redis sorted set (ZSET)
    const results = await redis.zrevrangebyscore(
      feedKey,
      max,
      min,
      "WITHSCORES",
      "LIMIT",
      0,
      limit
    );

    const postIds = [];
    let nextCursor = null;

    // Group WITHSCORES results flat array
    for (let i = 0; i < results.length; i += 2) {
      postIds.push(results[i]);
      nextCursor = results[i + 1]; // Set to last post's score/timestamp
    }

    if (postIds.length === 0) {
      return { posts: [], nextCursor: null };
    }

    // Hydra: Bulk fetch full post documents from local MongoDB replica cache
    const posts = await FeedRepository.findPostsByIds(postIds);

    // Sort documents to match the exact chronological sequence returned by Redis ZSET
    const postsMap = posts.reduce((map, post) => {
      map[post._id] = post;
      return map;
    }, {});

    const orderedPosts = postIds
      .map((id) => postsMap[id])
      .filter(Boolean); // Filters out any deleted/uncached posts

    return {
      posts: orderedPosts,
      nextCursor,
    };
  }
}

module.exports = new FeedService();
