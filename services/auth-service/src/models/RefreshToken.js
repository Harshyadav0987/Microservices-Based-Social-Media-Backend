const mongoose = require("mongoose");

/**
 * WHY REFRESH TOKENS LIVE IN THEIR OWN COLLECTION, HASHED:
 *
 * 1. A user can have multiple active sessions (phone, laptop, tablet) -
 *    each needs its own independently revocable token, so this can't be
 *    a single field on AuthUser.
 * 2. We store a HASH of the token (tokenHash), never the raw token -
 *    exactly like passwords. If this collection ever leaks, the tokens
 *    inside it are useless to an attacker without the original random
 *    value, which was only ever sent to the client once.
 * 3. ROTATION + REUSE DETECTION: every time a refresh token is used, it
 *    is immediately revoked and replaced with a new one
 *    (replacedByTokenHash links old -> new). If a REVOKED token is ever
 *    presented again, that's a strong signal the token was stolen and
 *    the attacker is racing the legitimate user - the correct response
 *    is to revoke the ENTIRE token family (every descendant token),
 *    forcing a fresh login everywhere. This is the industry-standard
 *    pattern (used by Auth0, Firebase Auth, etc.) for detecting refresh
 *    token theft without needing anomaly detection.
 */
const refreshTokenSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    familyId: {
      type: String, // shared across an entire rotation chain - lets us revoke a whole family at once
      required: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    replacedByTokenHash: {
      type: String,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

// NOTE: `unique: true` on tokenHash above already creates this index.
refreshTokenSchema.index({ userId: 1 });
refreshTokenSchema.index({ familyId: 1 });
// TTL index: MongoDB automatically deletes documents once expiresAt has
// passed - keeps this collection from growing unbounded with dead tokens
// forever, no manual cleanup job required.
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("RefreshToken", refreshTokenSchema);
