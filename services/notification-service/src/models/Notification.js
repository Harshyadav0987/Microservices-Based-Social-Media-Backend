const mongoose = require("mongoose");

/**
 * DATABASE DESIGN - NOTIFICATION COLLECTION:
 * 
 * 1. Scaling & Performance:
 *    - Structured with compound indexes to optimize user inbox reads.
 *    - `{ recipientId: 1, createdAt: -1 }` compound index handles fetching the feed.
 *    - `{ recipientId: 1, isRead: 1 }` compound index handles retrieving the unread count.
 * 
 * 2. Loose Coupling:
 *    - Formatted string content is generated and saved at ingestion time.
 *    - This avoids having to fetch user/post profiles synchronously during retrieval,
 *      ensuring O(1) read latency.
 */
const notificationSchema = new mongoose.Schema({
  recipientId: {
    type: String,
    required: true,
    index: true,
  },
  senderId: {
    type: String,
  },
  type: {
    type: String,
    enum: ["LIKE", "COMMENT", "FOLLOW", "MODERATION_ALERT"],
    required: true,
  },
  targetId: {
    type: String, // postId, commentId, etc.
  },
  content: {
    type: String,
    required: true,
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Compound index for chronological feeds
notificationSchema.index({ recipientId: 1, createdAt: -1 });

// Compound index for unread filters and counters
notificationSchema.index({ recipientId: 1, isRead: 1 });

module.exports = mongoose.model("Notification", notificationSchema);
