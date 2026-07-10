const Joi = require("joi");

/**
 * Password policy lives here, at the API boundary, not scattered across
 * the service layer. min(8) is a deliberately modest floor - the real
 * defense against weak passwords is bcrypt's cost factor plus account
 * lockout, not forcing users into complex-but-memorable-nowhere
 * password rules that just push them toward "Password1!" patterns.
 */
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  username: Joi.string()
    .pattern(/^[a-zA-Z0-9_]+$/)
    .min(3)
    .max(30)
    .required()
    .messages({
      "string.pattern.base": "username may only contain letters, numbers, and underscores",
    }),
  password: Joi.string().min(8).max(72).required(), // bcrypt silently truncates beyond 72 bytes - capping here avoids surprising behavior
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

module.exports = { registerSchema, loginSchema, refreshSchema };