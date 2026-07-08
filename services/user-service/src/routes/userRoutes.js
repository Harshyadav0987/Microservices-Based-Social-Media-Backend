const express = require("express");
const UserController = require("../controllers/UserController");
const requireAuth = require("../middlewares/requireAuth");

const router = express.Router();

/**
 * Route ordering matters: /me must be declared BEFORE /:userId, otherwise
 * Express would match "me" as a userId parameter on the generic route and
 * this specific route would never be reached.
 */
router.get("/me", requireAuth, UserController.getMyProfile);
router.patch("/me", requireAuth, UserController.updateMyProfile);

router.get("/:userId", UserController.getProfile); // public profile view, no auth required
router.get("/:userId/followers", UserController.getFollowers);
router.get("/:userId/following", UserController.getFollowing);

router.post("/:userId/follow", requireAuth, UserController.follow);
router.delete("/:userId/follow", requireAuth, UserController.unfollow);

module.exports = router;
