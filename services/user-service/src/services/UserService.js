const UserRepository = require("../repositories/UserRepository");
const FollowRepository = require("../repositories/FollowRepository");
const NotFoundError = require("../errors/NotFoundError");
const ConflictError = require("../errors/ConflictError");
const ValidationError = require("../errors/ValidationError");
const { publishUserFollowed, publishUserUnfollowed } = require("../events/publishers/userEventPublisher");

class UserService {
  async getProfile(userId) {
    const user = await UserRepository.findById(userId);
    if (!user) throw new NotFoundError("User not found");
    return user;
  }

  async updateProfile(userId, updates) {
    const user = await UserRepository.updateById(userId, updates);
    if (!user) throw new NotFoundError("User not found");
    return user;
  }

  /**
   * Follow flow, and WHY it's ordered this way:
   *
   * 1. Create the Follow document FIRST. Its unique compound index
   *    (followerId, followingId) is the actual source of truth and the
   *    thing that prevents duplicate follows under concurrent requests -
   *    this is a DATABASE-level guarantee, not an application-level "check
   *    then insert" (which has a race condition window between the check
   *    and the insert).
   * 2. Only after that succeeds, increment the denormalized counters.
   * 3. Only after that, publish the event (best-effort).
   *
   * NOTE ON CONSISTENCY: steps 1-3 are NOT wrapped in a single ACID
   * transaction here, because MongoDB multi-document transactions require
   * a replica set, and our local dev Mongo runs as a single standalone
   * node (Phase 2 trade-off - see docker-compose notes). In production,
   * you'd either run Mongo as a replica set and wrap steps 1-2 in a
   * session/transaction, or use the "transactional outbox" pattern for
   * step 3 (write the event to an outbox collection in the SAME
   * transaction as step 1, then a separate relay process publishes from
   * the outbox to RabbitMQ). This is a very common interview question:
   * "how do you avoid the dual-write problem between your DB and your
   * message broker?" - the outbox pattern is the textbook answer.
   */
  async followUser(followerId, followingId) {
    if (followerId === followingId) {
      throw new ValidationError("You cannot follow yourself");
    }

    const targetExists = await UserRepository.existsById(followingId);
    if (!targetExists) throw new NotFoundError("User to follow does not exist");

    const alreadyFollowing = await FollowRepository.exists(followerId, followingId);
    if (alreadyFollowing) throw new ConflictError("Already following this user");

    await FollowRepository.create(followerId, followingId);

    await Promise.all([
      UserRepository.incrementFollowersCount(followingId, 1),
      UserRepository.incrementFollowingCount(followerId, 1),
    ]);

    try {
      await publishUserFollowed({ followerId, followingId });
    } catch (err) {
      // The follow relationship is already persisted and is the source
      // of truth - a failed publish should never fail the user-facing
      // request. Log loudly so it can be reconciled/replayed.
      console.error("[user-service] Failed to publish user.followed event:", err.message);
    }

    return { followerId, followingId };
  }

  async unfollowUser(followerId, followingId) {
    const existing = await FollowRepository.exists(followerId, followingId);
    if (!existing) throw new NotFoundError("Follow relationship does not exist");

    await FollowRepository.remove(followerId, followingId);

    await Promise.all([
      UserRepository.incrementFollowersCount(followingId, -1),
      UserRepository.incrementFollowingCount(followerId, -1),
    ]);

    try {
      await publishUserUnfollowed({ followerId, followingId });
    } catch (err) {
      console.error("[user-service] Failed to publish user.unfollowed event:", err.message);
    }

    return { followerId, followingId };
  }

  async getFollowers(userId, pagination) {
    return FollowRepository.listFollowers(userId, pagination);
  }

  async getFollowing(userId, pagination) {
    return FollowRepository.listFollowing(userId, pagination);
  }
}

module.exports = new UserService();
