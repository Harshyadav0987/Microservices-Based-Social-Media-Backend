const express = require("express");
const ModerationController = require("../controllers/ModerationController");
const requireAuth = require("../middlewares/requireAuth");

const router = express.Router();

/**
 * Endpoints for manual content moderation reviews.
 * Access requires moderator authentication context.
 */
router.get("/pending", requireAuth, ModerationController.listPending);
router.post("/review", requireAuth, ModerationController.manualReview);

module.exports = router;
