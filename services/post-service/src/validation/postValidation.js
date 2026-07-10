const Joi = require("joi");

/**
 * Request validation schemas.
 * Prevents garbage/injection attacks from moving past the API gateway/routing boundary.
 */
const createPostSchema = Joi.object({
  content: Joi.string().trim().min(1).max(2200).required(),
  mediaUrl: Joi.string().uri().trim().allow(""),
  mediaType: Joi.string().valid("IMAGE", "VIDEO").uppercase().allow(""),
});

const updatePostSchema = Joi.object({
  content: Joi.string().trim().min(1).max(2200).required(),
});

const paginationQuerySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(20),
  cursor: Joi.string().hex().length(24).allow(null, ""),
  userId: Joi.string().trim().allow(null, ""), // optional filter by user
});

module.exports = {
  createPostSchema,
  updatePostSchema,
  paginationQuerySchema,
};
