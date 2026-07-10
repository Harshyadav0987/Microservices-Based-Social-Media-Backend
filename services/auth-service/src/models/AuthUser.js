const mongoose = require("mongoose");

/**
 * This is the ONLY place in the entire system that stores a password
 * hash. _id is the same UUID convention from Phase 4 - this service
 * MINTS that UUID at registration time and it becomes the canonical
 * userId every other service refers to.
 */
const authUserSchema = new mongoose.Schema(
  {
    _id: {
      type: String, // UUID, generated here at registration
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false, // NEVER returned by default queries - must opt in with .select("+passwordHash")
    },

    // --- Brute-force protection (account lockout) ---
    // A simple, self-contained defense that doesn't require Redis (that
    // comes in Phase 11 for a more sophisticated, horizontally-scalable
    // version). Storing this directly on the user document is fine at
    // this scale: it's per-user state, not a hot shared counter.
    failedLoginAttempts: {
      type: Number,
      default: 0,
    },
    lockedUntil: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true, _id: false }
);

// NOTE: `unique: true` on the email/username fields above already
// creates these indexes - explicit calls here would be duplicates.

module.exports = mongoose.model("AuthUser", authUserSchema);
