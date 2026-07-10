const EngagementRepository = require("../repositories/EngagementRepository");
const NotFoundError = require("../errors/NotFoundError");
const ConflictError = require("../errors/ConflictError");
const ForbiddenError = require("../errors/ForbiddenError");
const {
  publishLikeCreated,
  publishLikeDeleted,
  publishCommentCreated,
  publishCommentDeleted,
} = require("../events/publishers/engagementEventPublisher");

class EngagementService {
  // =========================================================
  // LIKES SERVICES
  // =========================================================

  async like(targetId, userId, targetType = "POST") {
    let authorId;
    let postId = targetId;

    if (targetType === "POST") {
      const postMeta = await EngagementRepository.getPostMeta(targetId);
      if (!postMeta || !postMeta.isApproved) {
        throw new NotFoundError("Post not found");
      }
      authorId = postMeta.authorId;
    } 
    
    else if (targetType === "COMMENT") {
      const comment = await EngagementRepository.findCommentById(targetId);
      if (!comment) throw new NotFoundError("Comment not found");

      // Verify the parent post is approved
      const postMeta = await EngagementRepository.getPostMeta(comment.postId);
      if (!postMeta || !postMeta.isApproved) {
        throw new NotFoundError("Post not found");
      }
      authorId = comment.userId; // The creator of the comment gets notified
      postId = comment.postId;
    }

    const alreadyLiked = await EngagementRepository.existsLike(targetId, userId, targetType);
    if (alreadyLiked) {
      throw new ConflictError(`You already liked this ${targetType.toLowerCase()}`);
    }

    const likeObj = await EngagementRepository.createLike(targetId, userId, targetType);

    try {
      await publishLikeCreated({
        postId,
        userId,
        authorId,
        targetType,
      });
    } catch (err) {
      console.error("[engagement-service] Failed to publish like.created event:", err.message);
    }

    return likeObj;
  }

  async unlike(targetId, userId, targetType = "POST") {
    let authorId;
    let postId = targetId;

    if (targetType === "POST") {
      const postMeta = await EngagementRepository.getPostMeta(targetId);
      if (!postMeta) throw new NotFoundError("Post not found");
      authorId = postMeta.authorId;
    } 
    
    else if (targetType === "COMMENT") {
      const comment = await EngagementRepository.findCommentById(targetId);
      if (!comment) throw new NotFoundError("Comment not found");
      authorId = comment.userId;
      postId = comment.postId;
    }

    const exists = await EngagementRepository.existsLike(targetId, userId, targetType);
    if (!exists) {
      throw new NotFoundError("Like relationship does not exist");
    }

    const deletedLike = await EngagementRepository.deleteLike(targetId, userId, targetType);

    try {
      await publishLikeDeleted({
        postId,
        userId,
        authorId,
        targetType,
      });
    } catch (err) {
      console.error("[engagement-service] Failed to publish like.deleted event:", err.message);
    }

    return deletedLike;
  }

  async getLikeCount(targetId, targetType = "POST") {
    if (targetType === "POST") {
      const postMeta = await EngagementRepository.getPostMeta(targetId);
      if (!postMeta || !postMeta.isApproved) {
        throw new NotFoundError("Post not found");
      }
    }
    const count = await EngagementRepository.getLikeCount(targetId, targetType);
    return { targetId, targetType, count };
  }

  async listLikes(targetId, targetType = "POST", pagination) {
    if (targetType === "POST") {
      const postMeta = await EngagementRepository.getPostMeta(targetId);
      if (!postMeta || !postMeta.isApproved) {
        throw new NotFoundError("Post not found");
      }
    }
    return EngagementRepository.listLikes(targetId, targetType, pagination);
  }

  // =========================================================
  // COMMENTS SERVICES
  // =========================================================

  async createComment(postId, userId, content) {
    const postMeta = await EngagementRepository.getPostMeta(postId);
    if (!postMeta || !postMeta.isApproved) {
      throw new NotFoundError("Post not found");
    }

    const comment = await EngagementRepository.createComment({
      postId,
      userId,
      content,
    });

    try {
      await publishCommentCreated({
        commentId: comment._id.toString(),
        postId,
        userId,
        authorId: postMeta.authorId,
        content,
      });
    } catch (err) {
      console.error("[engagement-service] Failed to publish comment.created event:", err.message);
    }

    return comment;
  }

  async updateComment(commentId, userId, content) {
    const comment = await EngagementRepository.findCommentById(commentId);
    if (!comment) throw new NotFoundError("Comment not found");

    if (comment.userId !== userId) {
      throw new ForbiddenError("You are not authorized to update this comment");
    }

    // Verify the post is still approved
    const postMeta = await EngagementRepository.getPostMeta(comment.postId);
    if (!postMeta || !postMeta.isApproved) {
      throw new NotFoundError("Post not found");
    }

    const updatedComment = await EngagementRepository.updateComment(commentId, userId, content);
    return updatedComment;
  }

  async deleteComment(commentId, userId) {
    const comment = await EngagementRepository.findCommentById(commentId);
    if (!comment) throw new NotFoundError("Comment not found");

    if (comment.userId !== userId) {
      throw new ForbiddenError("You are not authorized to delete this comment");
    }

    await EngagementRepository.deleteComment(commentId, userId);

    const postMeta = await EngagementRepository.getPostMeta(comment.postId);

    try {
      await publishCommentDeleted({
        commentId,
        postId: comment.postId,
        userId,
        authorId: postMeta ? postMeta.authorId : null,
      });
    } catch (err) {
      console.error("[engagement-service] Failed to publish comment.deleted event:", err.message);
    }

    return comment;
  }

  async listComments(postId, pagination) {
    const postMeta = await EngagementRepository.getPostMeta(postId);
    if (!postMeta || !postMeta.isApproved) {
      throw new NotFoundError("Post not found");
    }
    return EngagementRepository.listComments(postId, pagination);
  }
}

module.exports = new EngagementService();
