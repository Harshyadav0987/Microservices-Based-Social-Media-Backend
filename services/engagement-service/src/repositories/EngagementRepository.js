const Like = require("../models/Like");
const Comment = require("../models/Comment");
const PostMeta = require("../models/PostMeta");

class EngagementRepository {
  // =========================================================
  // LIKES DATA ACCESS
  // =========================================================

  async createLike(postId, userId, targetType = "POST") {
    return Like.create({ postId, userId, targetType });
  }

  async deleteLike(postId, userId, targetType = "POST") {
    return Like.findOneAndDelete({ postId, userId, targetType }).lean();
  }

  async existsLike(postId, userId, targetType = "POST") {
    const doc = await Like.exists({ postId, userId, targetType });
    return Boolean(doc);
  }

  async getLikeCount(postId, targetType = "POST") {
    return Like.countDocuments({ postId, targetType });
  }

  /**
   * Cursor pagination for listing users who liked a post or comment.
   */
  async listLikes(postId, targetType = "POST", { limit = 20, cursor = null } = {}) {
    const query = { postId, targetType };
    if (cursor) {
      query._id = { $lt: cursor };
    }
    return Like.find(query).sort({ _id: -1 }).limit(limit).lean();
  }

  // =========================================================
  // COMMENTS DATA ACCESS
  // =========================================================

  async createComment(commentData) {
    return Comment.create(commentData);
  }

  async findCommentById(commentId) {
    return Comment.findById(commentId).lean();
  }

  async updateComment(commentId, userId, content) {
    return Comment.findOneAndUpdate(
      { _id: commentId, userId },
      { $set: { content } },
      { new: true }
    ).lean();
  }

  async deleteComment(commentId, userId) {
    return Comment.findOneAndDelete({ _id: commentId, userId }).lean();
  }

  /**
   * Cursor pagination for comment listings sorted chronologically.
   */
  async listComments(postId, { limit = 20, cursor = null } = {}) {
    const query = { postId };
    if (cursor) {
      query._id = { $lt: cursor };
    }
    return Comment.find(query).sort({ _id: -1 }).limit(limit).lean();
  }

  // =========================================================
  // POSTMETA REPLICA CACHE
  // =========================================================

  async savePostMeta(postId, authorId) {
    return PostMeta.findOneAndUpdate(
      { _id: postId },
      { $set: { authorId, isApproved: false } },
      { upsert: true, new: true }
    ).lean();
  }

  async updatePostMetaStatus(postId, isApproved) {
    return PostMeta.findByIdAndUpdate(
      postId,
      { $set: { isApproved } },
      { new: true }
    ).lean();
  }

  async deletePostMeta(postId) {
    return PostMeta.findByIdAndDelete(postId).lean();
  }

  async getPostMeta(postId) {
    return PostMeta.findById(postId).lean();
  }

  /**
   * Cascade deletes all likes and comments associated with a deleted post.
   * Triggered by the content.post.deleted event consumer to prevent orphan data.
   */
  async deletePostLikesAndComments(postId) {
    const [likesResult, commentsResult] = await Promise.all([
      Like.deleteMany({ postId }),
      Comment.deleteMany({ postId }),
    ]);
    return {
      likesDeleted: likesResult.deletedCount,
      commentsDeleted: commentsResult.deletedCount,
    };
  }
}

module.exports = new EngagementRepository();
