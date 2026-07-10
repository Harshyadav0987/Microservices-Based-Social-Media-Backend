const mongoose = require("mongoose");

/**
 * DATABASE DESIGN - LIKE COLLECTION:
 * Enforces a unique compound index on { postId, userId, targetType }.
 * This physically prevents a user from liking a post or comment multiple times,
 * resolving concurrency race conditions at the database level.
 */
const likeSchema = new mongoose.Schema({
  postId: {
    type: String,
    required: true,
    index: true,
  },
  userId: {
    type: String,
    required: true,
    index: true,
  },
  targetType: {
    type: String,
    enum: ["POST", "COMMENT"],
    default: "POST",
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Enforce single-like constraint per user per target
likeSchema.index({ postId: 1, userId: 1, targetType: 1 }, { unique: true });

module.exports = mongoose.model("Like", likeSchema);
