const Post = require("../models/Post");
const FollowMeta = require("../models/FollowMeta");

class FeedRepository {
  // =========================================================
  // POST REPLICA DATA OPERATIONS
  // =========================================================
  async savePost(postData) {
    return Post.findOneAndUpdate(
      { _id: postData._id },
      { $set: postData },
      { upsert: true, new: true }
    );
  }

  async deletePost(postId) {
    return Post.deleteOne({ _id: postId });
  }

  async findPostsByIds(postIds) {
    return Post.find({ _id: { $in: postIds } }).lean();
  }

  async getRecentPostsByAuthor(authorId, limit = 20) {
    return Post.find({ userId: authorId, isApproved: true })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  }

  // =========================================================
  // FOLLOW REPLICA DATA OPERATIONS
  // =========================================================
  async saveFollow(followerId, followingId) {
    return FollowMeta.findOneAndUpdate(
      { followerId, followingId },
      { followerId, followingId },
      { upsert: true, new: true }
    );
  }

  async deleteFollow(followerId, followingId) {
    return FollowMeta.deleteOne({ followerId, followingId });
  }

  /**
   * Looks up all followers of a user from the local replica cache.
   */
  async getFollowers(userId) {
    const follows = await FollowMeta.find({ followingId: userId }).lean();
    return follows.map((f) => f.followerId);
  }
}

module.exports = new FeedRepository();
