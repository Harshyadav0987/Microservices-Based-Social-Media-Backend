const Joi = require("joi");

const searchQuerySchema = Joi.object({
  q: Joi.string().trim().min(1).max(100).required(),
  limit: Joi.number().integer().min(1).max(100).default(20),
  page: Joi.number().integer().min(1).default(1),
  devUserId: Joi.string().trim().allow(null, ""), // bypass parameter for local curl testing
});

module.exports = {
  searchQuerySchema,
};
