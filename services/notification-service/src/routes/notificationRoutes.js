const express = require("express");
const NotificationController = require("../controllers/NotificationController");
const requireAuth = require("../middlewares/requireAuth");

const router = express.Router();

/**
 * Endpoints for Notification feed actions.
 * All notification reading and status updates require authentication.
 */
router.get("/", requireAuth, NotificationController.listNotifications);
router.get("/unread-count", requireAuth, NotificationController.getUnreadCount);
router.patch("/read-all", requireAuth, NotificationController.markAllRead);
router.patch("/:notificationId/read", requireAuth, NotificationController.markRead);

module.exports = router;
