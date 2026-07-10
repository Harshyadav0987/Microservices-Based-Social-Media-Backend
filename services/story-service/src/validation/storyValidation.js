const Joi = require("joi");

const createStorySchema = Joi.object({
  content: Joi.string().trim().max(250).allow("").default(""),
  mediaUrl: Joi.string().trim().uri().required(),
  mediaType: Joi.string().valid("IMAGE", "VIDEO").required(),
});

module.exports = {
  createStorySchema,
};
