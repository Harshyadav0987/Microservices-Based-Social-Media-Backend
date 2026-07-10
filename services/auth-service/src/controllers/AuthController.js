const AuthService = require("../services/AuthService");
const { registerSchema, loginSchema, refreshSchema } = require("../validation/authValidation");
const ValidationError = require("../errors/ValidationError");

class AuthController {
  async register(req, res, next) {
    try {
      const { error, value } = registerSchema.validate(req.body);
      if (error) throw new ValidationError(error.details[0].message);

      const tokens = await AuthService.register(value);
      res.status(201).json({ success: true, data: tokens });
    } catch (err) {
      next(err);
    }
  }

  async login(req, res, next) {
    try {
      const { error, value } = loginSchema.validate(req.body);
      if (error) throw new ValidationError(error.details[0].message);

      const tokens = await AuthService.login(value);
      res.status(200).json({ success: true, data: tokens });
    } catch (err) {
      next(err);
    }
  }

  async refresh(req, res, next) {
    try {
      const { error, value } = refreshSchema.validate(req.body);
      if (error) throw new ValidationError(error.details[0].message);

      const tokens = await AuthService.refreshTokens(value.refreshToken);
      res.status(200).json({ success: true, data: tokens });
    } catch (err) {
      next(err);
    }
  }

  async logout(req, res, next) {
    try {
      const { error, value } = refreshSchema.validate(req.body);
      if (error) throw new ValidationError(error.details[0].message);

      await AuthService.logout(value.refreshToken);
      res.status(200).json({ success: true, data: { message: "Logged out" } });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AuthController();
