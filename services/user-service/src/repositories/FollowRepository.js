const Follow = require("../models/Follow");

class FollowRepository {
  async exists(followerId, followingId) {
    const doc = await Follow.exists({ followerId, followingId });
    return Boolean(doc);
  }

  async create(followerId, followingId) {
    return Follow.create({ followerId, followingId });
  }

  async remove(followerId, followingId) {
    return Follow.findOneAndDelete({ followerId, followingId });
  }

  /**
   * Cursor-based pagination (createdAt + _id as the cursor), NOT
   * offset-based (skip/limit). Offset pagination gets slower the deeper
   * you page (Mongo still has to walk past all skipped documents), and
   * results shift if new follows are inserted while paging. Cursor
   * pagination stays O(log n) via the index and is stable under inserts.
   */
  async listFollowers(userId, { limit = 20, cursor = null } = {}) {
    const query = { followingId: userId };
    if (cursor) {
      query._id = { $lt: cursor };
    }
    return Follow.find(query).sort({ _id: -1 }).limit(limit).lean();
  }

  async listFollowing(userId, { limit = 20, cursor = null } = {}) {
    const query = { followerId: userId };
    if (cursor) {
      query._id = { $lt: cursor };
    }
    return Follow.find(query).sort({ _id: -1 }).limit(limit).lean();
  }
}

module.exports = new FollowRepository();
