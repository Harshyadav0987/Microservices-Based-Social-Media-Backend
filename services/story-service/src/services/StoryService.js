const { v4: uuidv4 } = require("uuid");
const StoryRepository = require("../repositories/StoryRepository");
const { publishStoryCreated } = require("../events/publishers/storyEventPublisher");

class StoryService {
  /**
   * Creates a transient story and broadcasts it to RabbitMQ for audit scanning.
   */
  async createStory(userId, { content = "", mediaUrl, mediaType }) {
    const storyId = uuidv4();
    const createdAt = new Date();
    // Expiration set exactly to 24 hours after creation time
    const expiresAt = new Date(createdAt.getTime() + 24 * 60 * 60 * 1000);

    const storyData = {
      _id: storyId,
      userId,
      content,
      mediaUrl,
      mediaType,
      moderationStatus: "PENDING",
      expiresAt,
      createdAt,
      updatedAt: createdAt,
    };

    // Save story cache initially as PENDING
    const story = await StoryRepository.saveStory(storyData);
    console.log(`[story-service] Created story ${storyId} for user ${userId}`);

    // Dispatch out-of-band audit scanning event
    await publishStoryCreated({
      _id: storyId,
      userId,
      content,
      mediaUrl,
      mediaType,
    });

    return story;
  }

  /**
   * Gets approved active stories for a specific user.
   */
  async getUserStories(userId) {
    return StoryRepository.findActiveUserStories(userId);
  }

  /**
   * Builds the home story feed timeline, grouping active stories by author user IDs.
   */
  async getHomeStoriesFeed(userId) {
    // 1. Fetch user follows graph replica
    const followingIds = await StoryRepository.getFollowingList(userId);
    if (!followingIds || followingIds.length === 0) {
      return [];
    }

    // 2. Query active stories for all followed users
    const stories = await StoryRepository.findActiveStoriesForUsers(followingIds);

    // 3. Group stories by author ID (Instagram style)
    const groupedMap = {};
    for (const story of stories) {
      const authorId = story.userId;
      if (!groupedMap[authorId]) {
        groupedMap[authorId] = [];
      }
      groupedMap[authorId].push(story);
    }

    return Object.keys(groupedMap).map((authorId) => ({
      userId: authorId,
      stories: groupedMap[authorId],
    }));
  }
}

module.exports = new StoryService();
