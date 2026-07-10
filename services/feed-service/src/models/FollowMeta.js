const mongoose = require("mongoose");

/**
 * FollowMeta Schema:
 * Maintains a local replica of follows relationships inside feed_db.
 * Allows the feed-service to identify followers for Fan-Out-on-Write
 * without querying the user-service synchronously.
 */
const followMetaSchema = new mongoose.Schema({
  followerId: {
    type: String,
    required: true,
  },
  followingId: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Guaranteed uniqueness constraint and optimized lookup query matching
followMetaSchema.index({ followerId: 1, followingId: 1 }, { unique: true });
followMetaSchema.index({ followingId: 1 });

module.exports = mongoose.model("FollowMeta", followMetaSchema);
