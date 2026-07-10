const Joi = require("joi");

const paramIdSchema = Joi.object({
  notificationId: Joi.string().hex().length(24).required(),
});

const paginationQuerySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(20),
  cursor: Joi.string().hex().length(24).allow(null, ""),
  devUserId: Joi.string().trim().allow(null, ""),
});

module.exports = {
  paramIdSchema,
  paginationQuerySchema,
};
