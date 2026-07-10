const mongoose = require("mongoose");

/**
 * Post Schema:
 * Local replica of posts in feed_db.
 * Synchronized via RabbitMQ content and moderation events.
 * Caches actual post content so feed retrieval operates completely locally.
 */
const postSchema = new mongoose.Schema({
  _id: {
    type: String, // Matches the parent Post UUID string
    required: true,
  },
  userId: {
    type: String,
    required: true,
    index: true,
  },
  content: {
    type: String,
    required: true,
  },
  mediaUrl: {
    type: String,
  },
  mediaType: {
    type: String,
  },
  isApproved: {
    type: Boolean,
    default: false,
    index: true,
  },
  createdAt: {
    type: Date,
    required: true,
    index: true,
  },
});

// Index to fetch recent approved posts for follow timeline backfilling
postSchema.index({ userId: 1, isApproved: 1, createdAt: -1 });

module.exports = mongoose.model("Post", postSchema);
