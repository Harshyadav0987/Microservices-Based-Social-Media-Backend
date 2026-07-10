const RefreshToken = require("../models/RefreshToken");

class RefreshTokenRepository {
  async create({ userId, tokenHash, familyId, expiresAt }) {
    return RefreshToken.create({ userId, tokenHash, familyId, expiresAt });
  }

  async findByTokenHash(tokenHash) {
    return RefreshToken.findOne({ tokenHash });
  }

  async markRotated(tokenId, newTokenHash) {
    return RefreshToken.findByIdAndUpdate(tokenId, {
      revokedAt: new Date(),
      replacedByTokenHash: newTokenHash,
    });
  }

  /**
   * Theft-response: revoke every token in a family at once. Used when a
   * refresh token that was already rotated (and should be dead) gets
   * presented again - see AuthService.refreshTokens() for the full
   * reasoning.
   */
  async revokeFamily(familyId) {
    return RefreshToken.updateMany(
      { familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }

  async revokeByTokenHash(tokenHash) {
    return RefreshToken.findOneAndUpdate(
      { tokenHash },
      { $set: { revokedAt: new Date() } }
    );
  }
}

module.exports = new RefreshTokenRepository();
