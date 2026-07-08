const mongoose = require("mongoose");

/**
 * _id is deliberately a STRING (the UUID minted by Auth Service at
 * registration), not Mongo's default ObjectId. This keeps one consistent
 * user identifier usable across every service's database
 * (Post.authorId, Follow.followerId, Engagement.userId, etc.) without a
 * cross-service translation table.
 */
const userSchema = new mongoose.Schema(
  {
    _id: {
      type: String, // UUID from Auth Service's UserRegistered event
      required: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },
    displayName: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "",
    },
    bio: {
      type: String,
      maxlength: 160,
      default: "",
    },
    avatarUrl: {
      type: String,
      default: "",
    },
    isPrivate: {
      type: Boolean,
      default: false,
    },
    // Denormalized counters - see architecture explanation in Phase 4 notes.
    // Kept in sync via FollowRepository's atomic $inc operations, never
    // computed by counting the follows collection at read time.
    followersCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    followingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true, // adds createdAt / updatedAt automatically
    _id: false, // we're supplying our own string _id above
  }
);

// NOTE: the `unique: true` on the username field above already creates
// this index automatically - an explicit userSchema.index() call here
// would be a duplicate (Mongoose warns about this at startup).

module.exports = mongoose.model("User", userSchema);
