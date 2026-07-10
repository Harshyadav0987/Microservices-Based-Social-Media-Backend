const mongoose = require("mongoose");

/**
 * ModerationLog Schema:
 * Tracks content audits, automatic classifications, and moderator manual updates.
 */
const moderationLogSchema = new mongoose.Schema({
  _id: {
    type: String, // String UUID
    required: true,
  },
  contentId: {
    type: String,
    required: true,
    index: true,
  },
  contentType: {
    type: String,
    enum: ["POST", "STORY"],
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
    default: "",
  },
  mediaType: {
    type: String,
    default: "",
  },
  status: {
    type: String,
    enum: ["PENDING", "APPROVED", "REJECTED", "FLAGGED"],
    default: "PENDING",
    index: true,
  },
  moderatorNotes: {
    type: String,
    default: "",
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

module.exports = mongoose.model("ModerationLog", moderationLogSchema);
