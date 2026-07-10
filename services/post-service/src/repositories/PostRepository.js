const Post = require("../models/Post");

class PostRepository {
  async create(postData) {
    return Post.create(postData);
  }

  async findById(postId) {
    return Post.findById(postId).lean();
  }

  /**
   * Updates a post only if it belongs to the requesting user.
   * This operates as a secure single-step update to prevent authorization races.
   */
  async update(postId, userId, updates) {
    return Post.findOneAndUpdate(
      { _id: postId, userId },
      { $set: updates },
      { new: true }
    ).lean();
  }

  /**
   * Deletes a post only if it belongs to the requesting user.
   */
  async delete(postId, userId) {
    return Post.findOneAndDelete({ _id: postId, userId }).lean();
  }

  /**
   * Updates the moderation status of a post. Called by background consumer.
   */
  async updateStatus(postId, moderationStatus) {
    return Post.findByIdAndUpdate(
      postId,
      { $set: { moderationStatus } },
      { new: true }
    ).lean();
  }

  /**
   * Cursor-based pagination for public APPROVED feeds.
   * Stable under writes and fast using the { moderationStatus: 1, createdAt: -1 } index.
   */
  async listApproved({ limit = 20, cursor = null } = {}) {
    const query = { moderationStatus: "APPROVED" };
    if (cursor) {
      query._id = { $lt: cursor };
    }
    return Post.find(query).sort({ _id: -1 }).limit(limit).lean();
  }

  /**
   * Lists posts for a specific user profile.
   * If `includeUnapproved` is false, it only returns APPROVED posts.
   */
  async listByUser(userId, { limit = 20, cursor = null, includeUnapproved = false } = {}) {
    const query = { userId };
    
    if (!includeUnapproved) {
      query.moderationStatus = "APPROVED";
    }

    if (cursor) {
      query._id = { $lt: cursor };
    }

    return Post.find(query).sort({ _id: -1 }).limit(limit).lean();
  }
}

module.exports = new PostRepository();
