const Joi = require("joi");

/**
 * Why validate here with Joi instead of just trusting Mongoose schema
 * validation: Mongoose validation errors are thrown deep inside the
 * data-access layer and produce messy, Mongoose-specific error shapes.
 * Validating at the API boundary (before any DB call) gives clean,
 * predictable 400 responses and fails fast - no wasted DB round trip
 * for input that was never going to be valid.
 */
const updateProfileSchema = Joi.object({
  displayName: Joi.string().trim().max(60).allow(""),
  bio: Joi.string().trim().max(160).allow(""),
  avatarUrl: Joi.string().uri().allow(""),
  isPrivate: Joi.boolean(),
}).min(1); // at least one field must be present

const usernameParamSchema = Joi.object({
  userId: Joi.string().uuid().required(),
});

const paginationQuerySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(20),
  cursor: Joi.string().allow(null, ""),
});

module.exports = {
  updateProfileSchema,
  usernameParamSchema,
  paginationQuerySchema,
};
