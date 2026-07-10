const PostService = require("../services/PostService");
const {
  createPostSchema,
  updatePostSchema,
  paginationQuerySchema,
} = require("../validation/postValidation");
const ValidationError = require("../errors/ValidationError");

class PostController {
  async createPost(req, res, next) {
    try {
      const { error, value } = createPostSchema.validate(req.body);
      if (error) throw new ValidationError(error.details[0].message);

      const post = await PostService.createPost(req.userId, value);
      res.status(201).json({ success: true, data: post });
    } catch (err) {
      next(err);
    }
  }

  async getPost(req, res, next) {
    try {
      // Extract optional caller ID context to support viewing pending posts by their author.
      const currentUserId = req.header("x-user-id") || (process.env.DEV_BYPASS_AUTH === "true" ? req.query.devUserId : null) || null;
      const post = await PostService.getPost(req.params.postId, currentUserId);
      res.status(200).json({ success: true, data: post });
    } catch (err) {
      next(err);
    }
  }

  async listPosts(req, res, next) {
    try {
      const { error, value } = paginationQuerySchema.validate(req.query);
      if (error) throw new ValidationError(error.details[0].message);

      const posts = await PostService.listPosts(value);
      res.status(200).json({ success: true, data: posts });
    } catch (err) {
      next(err);
    }
  }

  async updatePost(req, res, next) {
    try {
      const { error, value } = updatePostSchema.validate(req.body);
      if (error) throw new ValidationError(error.details[0].message);

      const post = await PostService.updatePost(req.params.postId, req.userId, value);
      res.status(200).json({ success: true, data: post });
    } catch (err) {
      next(err);
    }
  }

  async deletePost(req, res, next) {
    try {
      const post = await PostService.deletePost(req.params.postId, req.userId);
      res.status(200).json({ success: true, data: { postId: post._id } });
    } catch (err) {
      next(err);
    }
  }

  async listUserPosts(req, res, next) {
    try {
      const { error, value } = paginationQuerySchema.validate(req.query);
      if (error) throw new ValidationError(error.details[0].message);

      const currentUserId = req.header("x-user-id") || (process.env.DEV_BYPASS_AUTH === "true" ? req.query.devUserId : null) || null;
      const posts = await PostService.listUserPosts(req.params.userId, currentUserId, value);
      res.status(200).json({ success: true, data: posts });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new PostController();
