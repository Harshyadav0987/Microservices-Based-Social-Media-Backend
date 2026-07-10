const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * WHY TWO SEPARATE SECRETS (JWT_ACCESS_SECRET vs JWT_REFRESH_SECRET):
 * this guarantees a leaked access token can never be misused as a
 * refresh token (or vice versa), even though both are structurally just
 * JWTs. An attacker who steals one has zero ability to forge the other
 * without also compromising the other secret.
 */
class TokenService {
  signAccessToken(userId) {
    return jwt.sign({ sub: userId }, process.env.JWT_ACCESS_SECRET, {
      expiresIn: ACCESS_TOKEN_TTL,
    });
  }

  verifyAccessToken(token) {
    return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  }

  /**
   * The refresh token itself is a high-entropy random string, NOT a JWT.
   * Why not a JWT here too? Because a JWT's claims (including expiry)
   * are self-contained and can't be revoked early - and revocability is
   * the entire point of the refresh token existing. A random opaque
   * token whose validity is checked against a database row gives us
   * that revocability "for free."
   */
  generateRefreshToken() {
    const rawToken = crypto.randomBytes(64).toString("hex");
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
    return { rawToken, tokenHash, expiresAt };
  }

  /**
   * SHA-256 is appropriate here (unlike for passwords) because refresh
   * tokens are already 512 bits of cryptographically random data, not
   * low-entropy user-chosen secrets. There's no brute-force dictionary
   * attack to defend against - we just need a fast, deterministic way to
   * look up "does this presented token match a stored hash" without
   * storing the raw token itself.
   */
  hashToken(rawToken) {
    return crypto.createHash("sha256").update(rawToken).digest("hex");
  }
}

module.exports = new TokenService();
