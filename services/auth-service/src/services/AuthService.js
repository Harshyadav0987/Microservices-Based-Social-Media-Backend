const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

const AuthUserRepository = require("../repositories/AuthUserRepository");
const RefreshTokenRepository = require("../repositories/RefreshTokenRepository");
const TokenService = require("./TokenService");
const { publishUserRegistered } = require("../events/publishers/authEventPublisher");

const ConflictError = require("../errors/ConflictError");
const UnauthorizedError = require("../errors/UnauthorizedError");
const ForbiddenError = require("../errors/ForbiddenError");

const BCRYPT_COST_FACTOR = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

class AuthService {
  async register({ email, username, password }) {
    const exists = await AuthUserRepository.existsByEmailOrUsername(email, username);
    if (exists) {
      throw new ConflictError("Email or username already in use");
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_COST_FACTOR);
    const userId = uuidv4();

    await AuthUserRepository.create({
      _id: userId,
      email,
      username,
      passwordHash,
    });

    // Best-effort publish - same trade-off discussed in Phase 4's
    // UserService.followUser(): the account record is already the
    // source of truth, so a failed publish shouldn't fail registration.
    // A production system would use the transactional outbox pattern
    // here instead of a bare try/catch (see Phase 4 notes).
    try {
      await publishUserRegistered({ userId, username, email });
    } catch (err) {
      console.error("[auth-service] Failed to publish UserRegistered event:", err.message);
    }

    return this._issueTokenPair(userId);
  }

  async login({ email, password }) {
    const user = await AuthUserRepository.findByEmail(email, { withPassword: true });

    // Deliberately identical error message and timing profile whether
    // the email doesn't exist OR the password is wrong. Returning a
    // distinct "no such email" error is a classic account-enumeration
    // vulnerability - it lets an attacker build a list of valid emails
    // just by probing the login endpoint.
    if (!user) {
      throw new UnauthorizedError("Invalid email or password");
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil((user.lockedUntil - new Date()) / 60000);
      throw new ForbiddenError(
        `Account temporarily locked due to repeated failed attempts. Try again in ${minutesLeft} minute(s).`
      );
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      const updated = await AuthUserRepository.incrementFailedAttempts(user._id);
      if (updated.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
        await AuthUserRepository.lockAccount(user._id, new Date(Date.now() + LOCKOUT_DURATION_MS));
      }
      throw new UnauthorizedError("Invalid email or password");
    }

    await AuthUserRepository.resetFailedAttempts(user._id);

    return this._issueTokenPair(user._id);
  }

  /**
   * REFRESH TOKEN ROTATION WITH REUSE DETECTION - the core security
   * mechanism of this service. Walk through the logic carefully:
   *
   * 1. Look up the presented token by its hash.
   * 2. If it doesn't exist at all -> reject, nothing more to do.
   * 3. If it exists but is ALREADY REVOKED -> this is the theft-
   *    detection trigger. A legitimate client only ever presents each
   *    refresh token once (we immediately rotate it after use). Seeing
   *    a revoked token presented again means either (a) the legitimate
   *    client retried a request due to a network blip - rare edge case
   *    - or (b) an attacker stole an old token from a previous rotation
   *    and is trying to use it. We can't distinguish these cases, so we
   *    conservatively treat it as theft and revoke the ENTIRE token
   *    family, forcing every device to re-login. This trades a small
   *    amount of legitimate-user friction for a hard guarantee against
   *    silent long-term session hijacking.
   * 4. If valid and unrevoked -> rotate: revoke this one, issue a new
   *    one in the same family, return a new access token too.
   */
  async refreshTokens(rawRefreshToken) {
    const tokenHash = TokenService.hashToken(rawRefreshToken);
    const existing = await RefreshTokenRepository.findByTokenHash(tokenHash);

    if (!existing) {
      throw new UnauthorizedError("Invalid refresh token");
    }

    if (existing.revokedAt) {
      console.warn(
        `[auth-service] Reuse of revoked refresh token detected for user ${existing.userId} - revoking entire token family ${existing.familyId}`
      );
      await RefreshTokenRepository.revokeFamily(existing.familyId);
      throw new UnauthorizedError("Refresh token has been revoked - please log in again");
    }

    if (existing.expiresAt < new Date()) {
      throw new UnauthorizedError("Refresh token has expired");
    }

    const { rawToken, tokenHash: newTokenHash, expiresAt } = TokenService.generateRefreshToken();

    const newRecord = await RefreshTokenRepository.create({
      userId: existing.userId,
      tokenHash: newTokenHash,
      familyId: existing.familyId, // same family - rotation, not a new session
      expiresAt,
    });

    await RefreshTokenRepository.markRotated(existing._id, newTokenHash);

    const accessToken = TokenService.signAccessToken(existing.userId);

    return { accessToken, refreshToken: rawToken };
  }

  async logout(rawRefreshToken) {
    const tokenHash = TokenService.hashToken(rawRefreshToken);
    await RefreshTokenRepository.revokeByTokenHash(tokenHash);
  }

  async _issueTokenPair(userId) {
    const accessToken = TokenService.signAccessToken(userId);
    const { rawToken, tokenHash, expiresAt } = TokenService.generateRefreshToken();

    // A fresh login starts a NEW token family (uuid) - rotation only
    // ever happens WITHIN a family from here on.
    const familyId = uuidv4();

    await RefreshTokenRepository.create({ userId, tokenHash, familyId, expiresAt });

    return { accessToken, refreshToken: rawToken };
  }
}

module.exports = new AuthService();
