const AuthUser = require("../models/AuthUser");

class AuthUserRepository {
  async create(userData) {
    return AuthUser.create(userData);
  }

  async findByEmail(email, { withPassword = false } = {}) {
    const query = AuthUser.findOne({ email });
    if (withPassword) query.select("+passwordHash");
    return query.exec();
  }

  async findById(userId) {
    return AuthUser.findById(userId);
  }

  async existsByEmailOrUsername(email, username) {
    const doc = await AuthUser.exists({ $or: [{ email }, { username }] });
    return Boolean(doc);
  }

  async incrementFailedAttempts(userId) {
    return AuthUser.findByIdAndUpdate(
      userId,
      { $inc: { failedLoginAttempts: 1 } },
      { new: true }
    );
  }

  async lockAccount(userId, lockedUntil) {
    return AuthUser.findByIdAndUpdate(userId, { lockedUntil, failedLoginAttempts: 0 });
  }

  async resetFailedAttempts(userId) {
    return AuthUser.findByIdAndUpdate(userId, { failedLoginAttempts: 0, lockedUntil: null });
  }
}

module.exports = new AuthUserRepository();
