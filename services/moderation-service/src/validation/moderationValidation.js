const Joi = require("joi");

const manualReviewSchema = Joi.object({
  contentId: Joi.string().required(),
  action: Joi.string().valid("APPROVE", "REJECT").required(),
  moderatorNotes: Joi.string().trim().max(500).allow("").default(""),
});

module.exports = {
  manualReviewSchema,
};
