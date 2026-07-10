const mongoose = require("mongoose");

/**
 * FollowMeta Schema:
 * Story-service local replica cache of follow relationships in story_db.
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
});

// Enforce unique composite key
followMetaSchema.index({ followerId: 1, followingId: 1 }, { unique: true });

module.exports = mongoose.model("FollowMeta", followMetaSchema);
