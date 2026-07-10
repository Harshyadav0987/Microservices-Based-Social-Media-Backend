const NotificationRepository = require("../repositories/NotificationRepository");
const NotFoundError = require("../errors/NotFoundError");

class NotificationService {
  async listNotifications(recipientId, pagination) {
    return NotificationRepository.listForUser(recipientId, pagination);
  }

  async markRead(notificationId, recipientId) {
    const notification = await NotificationRepository.findById(notificationId);
    if (!notification) throw new NotFoundError("Notification not found");

    if (notification.recipientId !== recipientId) {
      throw new NotFoundError("Notification not found"); // Prevents other users from snooping on notification presence
    }

    return NotificationRepository.markAsRead(notificationId, recipientId);
  }

  async markAllAsRead(recipientId) {
    await NotificationRepository.markAllAsRead(recipientId);
    return { success: true };
  }

  async getUnreadCount(recipientId) {
    const count = await NotificationRepository.getUnreadCount(recipientId);
    return { count };
  }
}

module.exports = new NotificationService();
