const ModerationService = require("../services/ModerationService");
const { manualReviewSchema } = require("../validation/moderationValidation");
const ValidationError = require("../errors/ValidationError");

class ModerationController {
  async listPending(req, res, next) {
    try {
      const flaggedLogs = await ModerationService.listFlagged();
      res.status(200).json({ success: true, data: flaggedLogs });
    } catch (err) {
      next(err);
    }
  }

  async manualReview(req, res, next) {
    try {
      const { error, value } = manualReviewSchema.validate(req.body);
      if (error) throw new ValidationError(error.details[0].message);

      const log = await ModerationService.overrideDecision(
        value.contentId,
        value.action,
        value.moderatorNotes
      );

      res.status(200).json({ success: true, data: log });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new ModerationController();
