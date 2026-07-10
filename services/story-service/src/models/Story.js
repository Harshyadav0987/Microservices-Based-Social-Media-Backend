const mongoose = require("mongoose");

/**
 * Story Schema:
 * Handles transient content that expires 24 hours after creation.
 */
const storySchema = new mongoose.Schema({
  _id: {
    type: String, // UUID string
    required: true,
  },
  userId: {
    type: String,
    required: true,
    index: true,
  },
  content: {
    type: String,
    default: "",
  },
  mediaUrl: {
    type: String,
    required: true,
  },
  mediaType: {
    type: String,
    enum: ["IMAGE", "VIDEO"],
    required: true,
  },
  moderationStatus: {
    type: String,
    enum: ["PENDING", "APPROVED", "REJECTED", "FLAGGED"],
    default: "PENDING",
    index: true,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Database-level automatic expiration via TTL Index.
storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Composite index for fast feed querying (author list + active filtering)
storySchema.index({ userId: 1, moderationStatus: 1, expiresAt: 1 });

module.exports = mongoose.model("Story", storySchema);
