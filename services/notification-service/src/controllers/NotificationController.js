const NotificationService = require("../services/NotificationService");
const {
  paramIdSchema,
  paginationQuerySchema,
} = require("../validation/notificationValidation");
const ValidationError = require("../errors/ValidationError");

class NotificationController {
  async listNotifications(req, res, next) {
    try {
      const { error, value } = paginationQuerySchema.validate(req.query);
      if (error) throw new ValidationError(error.details[0].message);

      const result = await NotificationService.listNotifications(req.userId, value);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async markRead(req, res, next) {
    try {
      const { error, value } = paramIdSchema.validate(req.params);
      if (error) throw new ValidationError(error.details[0].message);

      const result = await NotificationService.markRead(value.notificationId, req.userId);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async markAllRead(req, res, next) {
    try {
      const result = await NotificationService.markAllAsRead(req.userId);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getUnreadCount(req, res, next) {
    try {
      const result = await NotificationService.getUnreadCount(req.userId);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new NotificationController();
