const Joi = require("joi");

const feedQuerySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(20),
  cursor: Joi.string().trim().allow(null, ""), // Expects score (timestamp ms) or string
  devUserId: Joi.string().trim().allow(null, ""), // optional bypass header context for curl
});

module.exports = {
  feedQuerySchema,
};
