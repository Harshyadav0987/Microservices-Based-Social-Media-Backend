const express = require("express");
const StoryController = require("../controllers/StoryController");
const requireAuth = require("../middlewares/requireAuth");

const router = express.Router();

/**
 * Endpoints for transient story posts.
 */
router.post("/", requireAuth, StoryController.createStory);
router.get("/feed", requireAuth, StoryController.getFeedStories);
router.get("/user/:userId", StoryController.getUserStories);

module.exports = router;
