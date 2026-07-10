const Story = require("../models/Story");
const FollowMeta = require("../models/FollowMeta");

class StoryRepository {
  async saveStory(storyData) {
    return Story.findOneAndUpdate(
      { _id: storyData._id },
      { $set: storyData },
      { upsert: true, new: true }
    );
  }

  async findStoryById(storyId) {
    return Story.findById(storyId).lean();
  }

  async deleteStory(storyId) {
    return Story.deleteOne({ _id: storyId });
  }

  async saveFollow(followerId, followingId) {
    return FollowMeta.findOneAndUpdate(
      { followerId, followingId },
      { $set: { followerId, followingId } },
      { upsert: true, new: true }
    );
  }

  async deleteFollow(followerId, followingId) {
    return FollowMeta.deleteOne({ followerId, followingId });
  }

  async getFollowingList(followerId) {
    const follows = await FollowMeta.find({ followerId }).lean();
    return follows.map((f) => f.followingId);
  }

  async findActiveUserStories(userId) {
    return Story.find({
      userId,
      moderationStatus: "APPROVED",
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: 1 })
      .lean();
  }

  async findActiveStoriesForUsers(userIds) {
    return Story.find({
      userId: { $in: userIds },
      moderationStatus: "APPROVED",
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .lean();
  }
}

module.exports = new StoryRepository();
