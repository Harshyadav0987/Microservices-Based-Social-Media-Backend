const EngagementService = require("../services/EngagementService");
const {
  commentParamsSchema,
  createCommentSchema,
  updateCommentSchema,
  paginationQuerySchema,
} = require("../validation/engagementValidation");
const ValidationError = require("../errors/ValidationError");

class CommentController {
  async createComment(req, res, next) {
    try {
      const { error: paramsError, value: params } = commentParamsSchema.validate(req.params);
      if (paramsError) throw new ValidationError(paramsError.details[0].message);

      const { error: bodyError, value: body } = createCommentSchema.validate(req.body);
      if (bodyError) throw new ValidationError(bodyError.details[0].message);

      const result = await EngagementService.createComment(params.postId, req.userId, body.content);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async updateComment(req, res, next) {
    try {
      const { error: bodyError, value: body } = updateCommentSchema.validate(req.body);
      if (bodyError) throw new ValidationError(bodyError.details[0].message);

      const result = await EngagementService.updateComment(req.params.commentId, req.userId, body.content);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async deleteComment(req, res, next) {
    try {
      const result = await EngagementService.deleteComment(req.params.commentId, req.userId);
      res.status(200).json({ success: true, data: { commentId: result._id } });
    } catch (err) {
      next(err);
    }
  }

  async listComments(req, res, next) {
    try {
      const { error: paramsError, value: params } = commentParamsSchema.validate(req.params);
      if (paramsError) throw new ValidationError(paramsError.details[0].message);

      const { error: queryError, value: query } = paginationQuerySchema.validate(req.query);
      if (queryError) throw new ValidationError(queryError.details[0].message);

      const result = await EngagementService.listComments(params.postId, query);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new CommentController();
