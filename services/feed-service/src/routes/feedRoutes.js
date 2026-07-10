const express = require("express");
const FeedController = require("../controllers/FeedController");
const requireAuth = require("../middlewares/requireAuth");

const router = express.Router();

/**
 * Endpoints for Feed Service timeline access.
 * Timelines are user-specific and require authentication context.
 */
router.get("/", requireAuth, FeedController.getFeed);

module.exports = router;
