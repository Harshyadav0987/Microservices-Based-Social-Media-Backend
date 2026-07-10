const StoryService = require("../services/StoryService");
const { createStorySchema } = require("../validation/storyValidation");
const ValidationError = require("../errors/ValidationError");

class StoryController {
  async createStory(req, res, next) {
    try {
      const { error, value } = createStorySchema.validate(req.body);
      if (error) throw new ValidationError(error.details[0].message);

      const story = await StoryService.createStory(req.userId, value);
      res.status(201).json({ success: true, data: story });
    } catch (err) {
      next(err);
    }
  }

  async getUserStories(req, res, next) {
    try {
      const { userId } = req.params;
      const stories = await StoryService.getUserStories(userId);
      res.status(200).json({ success: true, data: stories });
    } catch (err) {
      next(err);
    }
  }

  async getFeedStories(req, res, next) {
    try {
      const stories = await StoryService.getHomeStoriesFeed(req.userId);
      res.status(200).json({ success: true, data: stories });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new StoryController();
