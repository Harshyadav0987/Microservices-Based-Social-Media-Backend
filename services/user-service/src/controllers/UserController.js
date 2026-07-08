const UserService = require("../services/UserService");
const {
  updateProfileSchema,
  paginationQuerySchema,
} = require("../validation/userValidation");
const ValidationError = require("../errors/ValidationError");

/**
 * Controllers stay deliberately thin - just translate HTTP in, call the
 * service layer, translate the result back to HTTP. Any business rule
 * (uniqueness checks, counter updates, event publishing) lives in
 * UserService, not here. This split is what makes the service layer
 * unit-testable without spinning up Express at all.
 */
class UserController {
  async getProfile(req, res, next) {
    try {
      const user = await UserService.getProfile(req.params.userId);
      res.status(200).json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }

  async getMyProfile(req, res, next) {
    try {
      const user = await UserService.getProfile(req.userId);
      res.status(200).json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }

  async updateMyProfile(req, res, next) {
    try {
      const { error, value } = updateProfileSchema.validate(req.body);
      if (error) throw new ValidationError(error.details[0].message);

      const user = await UserService.updateProfile(req.userId, value);
      res.status(200).json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }

  async follow(req, res, next) {
    try {
      const result = await UserService.followUser(req.userId, req.params.userId);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async unfollow(req, res, next) {
    try {
      const result = await UserService.unfollowUser(req.userId, req.params.userId);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getFollowers(req, res, next) {
    try {
      const { error, value } = paginationQuerySchema.validate(req.query);
      if (error) throw new ValidationError(error.details[0].message);

      const followers = await UserService.getFollowers(req.params.userId, value);
      res.status(200).json({ success: true, data: followers });
    } catch (err) {
      next(err);
    }
  }

  async getFollowing(req, res, next) {
    try {
      const { error, value } = paginationQuerySchema.validate(req.query);
      if (error) throw new ValidationError(error.details[0].message);

      const following = await UserService.getFollowing(req.params.userId, value);
      res.status(200).json({ success: true, data: following });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new UserController();
