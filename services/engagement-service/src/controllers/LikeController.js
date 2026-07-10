const EngagementService = require("../services/EngagementService");
const {
  likeParamsSchema,
  paginationQuerySchema,
} = require("../validation/engagementValidation");
const ValidationError = require("../errors/ValidationError");

class LikeController {
  async like(req, res, next) {
    try {
      const { error, value } = likeParamsSchema.validate(req.params);
      if (error) throw new ValidationError(error.details[0].message);

      const result = await EngagementService.like(value.targetId, req.userId, value.targetType);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async unlike(req, res, next) {
    try {
      const { error, value } = likeParamsSchema.validate(req.params);
      if (error) throw new ValidationError(error.details[0].message);

      const result = await EngagementService.unlike(value.targetId, req.userId, value.targetType);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getLikeCount(req, res, next) {
    try {
      const { error, value } = likeParamsSchema.validate(req.params);
      if (error) throw new ValidationError(error.details[0].message);

      const result = await EngagementService.getLikeCount(value.targetId, value.targetType);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async listLikes(req, res, next) {
    try {
      const { error: paramsError, value: params } = likeParamsSchema.validate(req.params);
      if (paramsError) throw new ValidationError(paramsError.details[0].message);

      const { error: queryError, value: query } = paginationQuerySchema.validate(req.query);
      if (queryError) throw new ValidationError(queryError.details[0].message);

      const result = await EngagementService.listLikes(params.targetId, params.targetType, query);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new LikeController();
