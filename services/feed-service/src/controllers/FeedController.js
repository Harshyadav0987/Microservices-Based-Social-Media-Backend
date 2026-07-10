const FeedService = require("../services/FeedService");
const { feedQuerySchema } = require("../validation/feedValidation");
const ValidationError = require("../errors/ValidationError");

class FeedController {
  async getFeed(req, res, next) {
    try {
      const { error, value } = feedQuerySchema.validate(req.query);
      if (error) throw new ValidationError(error.details[0].message);

      const result = await FeedService.getFeed(req.userId, value);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new FeedController();
