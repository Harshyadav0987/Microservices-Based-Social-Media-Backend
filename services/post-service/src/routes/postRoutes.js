const express = require("express");
const PostController = require("../controllers/PostController");
const requireAuth = require("../middlewares/requireAuth");

const router = express.Router();

/**
 * Route declarations.
 * Authentication constraints are mounted explicitly.
 * Public reads (listing approved posts, visiting user profiles, or single post views)
 * do not block unauthenticated requests.
 */
router.post("/", requireAuth, PostController.createPost);
router.get("/", PostController.listPosts);
router.get("/user/:userId", PostController.listUserPosts);
router.get("/:postId", PostController.getPost);
router.patch("/:postId", requireAuth, PostController.updatePost);
router.delete("/:postId", requireAuth, PostController.deletePost);

module.exports = router;
