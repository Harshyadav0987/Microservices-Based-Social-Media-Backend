const mongoose = require("mongoose");

const followSchema = new mongoose.Schema(
  {
    followerId: {
      type: String, // user doing the following
      required: true,
    },
    followingId: {
      type: String, // user being followed
      required: true,
    },
  },
  { timestamps: true }
);

// Compound unique index: prevents the same follow relationship being
// created twice (race-condition-proof at the DB level, not just checked
// in application code), and serves "who does X follow" queries since
// followerId is the leading field.
followSchema.index({ followerId: 1, followingId: 1 }, { unique: true });

// Separate index needed for the REVERSE lookup ("who follows X").
// The compound index above can't efficiently serve this because
// followingId isn't the leading field in it.
followSchema.index({ followingId: 1 });

module.exports = mongoose.model("Follow", followSchema);
