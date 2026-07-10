const Notification = require("../models/Notification");

class NotificationRepository {
  async create(notificationData) {
    return Notification.create(notificationData);
  }

  async findById(id) {
    return Notification.findById(id).lean();
  }

  /**
   * Lists notifications for a specific user using cursor-based pagination.
   */
  async listForUser(recipientId, { limit = 20, cursor = null } = {}) {
    const query = { recipientId };
    if (cursor) {
      query._id = { $lt: cursor };
    }
    return Notification.find(query).sort({ _id: -1 }).limit(limit).lean();
  }

  /**
   * Marks a single notification as read if it belongs to the recipient.
   */
  async markAsRead(id, recipientId) {
    return Notification.findOneAndUpdate(
      { _id: id, recipientId },
      { $set: { isRead: true } },
      { new: true }
    ).lean();
  }

  /**
   * Marks all unread notifications for a user as read.
   */
  async markAllAsRead(recipientId) {
    return Notification.updateMany(
      { recipientId, isRead: false },
      { $set: { isRead: true } }
    );
  }

  /**
   * Counts unread notifications.
   * Hits the { recipientId: 1, isRead: 1 } compound index for fast count checks.
   */
  async getUnreadCount(recipientId) {
    return Notification.countDocuments({ recipientId, isRead: false });
  }
}

module.exports = new NotificationRepository();
