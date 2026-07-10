const mongoose = require("mongoose");

/**
 * DATABASE DESIGN - POSTMETA COLLECTION:
 * Serves as an event-driven cache replica for post state.
 * By storing the authorId and approval status locally, the engagement service
 * can immediately validate likes and comments without synchronous inter-service
 * HTTP network calls.
 */
const postMetaSchema = new mongoose.Schema(
  {
    _id: {
      type: String, // Matches the postId string
      required: true,
    },
    authorId: {
      type: String,
      required: true,
    },
    isApproved: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    _id: false, // Prevents auto-generating _id since we supply postId as the _id key
  }
);

module.exports = mongoose.model("PostMeta", postMetaSchema);
