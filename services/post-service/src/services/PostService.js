const PostRepository = require("../repositories/PostRepository");
const NotFoundError = require("../errors/NotFoundError");
const ForbiddenError = require("../errors/ForbiddenError");
const {
  publishPostCreated,
  publishPostUpdated,
  publishPostDeleted,
} = require("../events/publishers/postEventPublisher");

class PostService {
  /**
   * Creates a post in the database with status PENDING.
   * Immediately publishes content.post.created event to RabbitMQ for moderation.
   */
  async createPost(userId, postData) {
    const post = await PostRepository.create({
      userId,
      content: postData.content,
      mediaUrl: postData.mediaUrl || "",
      mediaType: postData.mediaType || undefined,
      moderationStatus: "PENDING",
    });

    try {
      await publishPostCreated(post);
    } catch (err) {
      console.error("[post-service] Failed to publish post.created event:", err.message);
      // Operational detail: The post is saved in DB in PENDING status.
      // In production, we would use a transactional outbox pattern to retry publishing,
      // but for this phase, we log the failure to avoid blocking the user API.
    }

    return post;
  }

  /**
   * Retrieves a single post.
   * SECURITY BOUNDARY: If the post is not APPROVED, only the creator of the post
   * can retrieve it. Other users receive a 404 to hide the existence of the post.
   */
  async getPost(postId, currentUserId = null) {
    const post = await PostRepository.findById(postId);
    if (!post) throw new NotFoundError("Post not found");

    if (post.moderationStatus !== "APPROVED" && post.userId !== currentUserId) {
      // Return 404 instead of 403 to prevent resource-existence sniffing attacks
      throw new NotFoundError("Post not found");
    }

    return post;
  }

  /**
   * Updates post content.
   * SECURITY: Verifies that the updating user owns the post.
   * SAFETY: Resetting moderationStatus to PENDING is mandatory for text modifications.
   */
  async updatePost(postId, userId, updates) {
    const post = await PostRepository.findById(postId);
    if (!post) throw new NotFoundError("Post not found");

    if (post.userId !== userId) {
      throw new ForbiddenError("You are not authorized to update this post");
    }

    // Force post back to PENDING for re-moderation since text has changed
    const updatedPost = await PostRepository.update(postId, userId, {
      content: updates.content,
      moderationStatus: "PENDING",
    });

    try {
      await publishPostUpdated(updatedPost);
    } catch (err) {
      console.error("[post-service] Failed to publish post.updated event:", err.message);
    }

    return updatedPost;
  }

  /**
   * Deletes a post.
   * SECURITY: Verifies ownership.
   * NOTIFICATION: Publishes post.deleted to cleanup downstream feeds & comments.
   */
  async deletePost(postId, userId) {
    const post = await PostRepository.findById(postId);
    if (!post) throw new NotFoundError("Post not found");

    if (post.userId !== userId) {
      throw new ForbiddenError("You are not authorized to delete this post");
    }

    await PostRepository.delete(postId, userId);

    try {
      await publishPostDeleted(postId, userId);
    } catch (err) {
      console.error("[post-service] Failed to publish post.deleted event:", err.message);
    }

    return post;
  }

  /**
   * Lists approved posts in chronological order using cursor-based pagination.
   */
  async listPosts(pagination) {
    return PostRepository.listApproved(pagination);
  }

  /**
   * Lists posts created by a specific user.
   * Allows showing unapproved (pending) posts if the caller is the profile owner.
   */
  async listUserPosts(userId, currentUserId, pagination) {
    const includeUnapproved = userId === currentUserId;
    return PostRepository.listByUser(userId, {
      ...pagination,
      includeUnapproved,
    });
  }
}

module.exports = new PostService();
