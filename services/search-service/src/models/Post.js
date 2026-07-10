const mongoose = require("mongoose");

/**
 * Post Schema:
 * Search-service replica cache of posts in search_db.
 * Built with a full-text search index on the 'content' field.
 */
const postSchema = new mongoose.Schema({
  _id: {
    type: String, // Matches parent Post UUID string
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

// Configure Mongoose native full-text index
postSchema.index({ content: "text" });

// Index for chronological/filtering search boundaries
postSchema.index({ isApproved: 1, createdAt: -1 });

module.exports = mongoose.model("Post", postSchema);
