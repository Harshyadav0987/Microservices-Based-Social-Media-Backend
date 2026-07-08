const User = require("../models/User");

/**
 * Repository pattern: this is the ONLY file in the service allowed to
 * import the User model directly. UserService (business logic) calls
 * these methods instead of touching Mongoose directly. This means if we
 * ever swap MongoDB for something else, or insert a caching layer
 * transparently (Phase 11 - Redis), only this file changes.
 */
class UserRepository {
  async create(userData) {
    return User.create(userData);
  }

  async findById(userId) {
    return User.findById(userId).lean();
  }

  async findByUsername(username) {
    return User.findOne({ username }).lean();
  }

  async updateById(userId, updates) {
    return User.findByIdAndUpdate(userId, { $set: updates }, { new: true }).lean();
  }

  async existsById(userId) {
    const doc = await User.exists({ _id: userId });
    return Boolean(doc);
  }

  /**
   * Atomic counter increment - NEVER read-modify-write the counter
   * (read count, add 1, save) since concurrent follows would cause lost
   * updates. $inc is atomic at the MongoDB level regardless of concurrency.
   */
  async incrementFollowersCount(userId, delta) {
    return User.findByIdAndUpdate(userId, { $inc: { followersCount: delta } });
  }

  async incrementFollowingCount(userId, delta) {
    return User.findByIdAndUpdate(userId, { $inc: { followingCount: delta } });
  }
}

module.exports = new UserRepository();
