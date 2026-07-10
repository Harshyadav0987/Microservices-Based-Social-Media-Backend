const Joi = require("joi");

const likeParamsSchema = Joi.object({
  targetType: Joi.string().valid("POST", "COMMENT").uppercase().required(),
  targetId: Joi.string().trim().required(),
});

const commentParamsSchema = Joi.object({
  postId: Joi.string().trim().required(),
});

const createCommentSchema = Joi.object({
  content: Joi.string().trim().min(1).max(1000).required(),
});

const updateCommentSchema = Joi.object({
  content: Joi.string().trim().min(1).max(1000).required(),
});

const paginationQuerySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(20),
  cursor: Joi.string().hex().length(24).allow(null, ""),
});

module.exports = {
  likeParamsSchema,
  commentParamsSchema,
  createCommentSchema,
  updateCommentSchema,
  paginationQuerySchema,
};
