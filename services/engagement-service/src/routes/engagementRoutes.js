const express = require("express");
const LikeController = require("../controllers/LikeController");
const CommentController = require("../controllers/CommentController");
const requireAuth = require("../middlewares/requireAuth");

const router = express.Router();

// =========================================================
// LIKES ROUTING
// =========================================================
router.post("/likes/:targetType/:targetId", requireAuth, LikeController.like);
router.delete("/likes/:targetType/:targetId", requireAuth, LikeController.unlike);
router.get("/likes/:targetType/:targetId/count", LikeController.getLikeCount);
router.get("/likes/:targetType/:targetId", LikeController.listLikes);

// =========================================================
// COMMENTS ROUTING
// =========================================================
router.post("/comments/:postId", requireAuth, CommentController.createComment);
router.patch("/comments/:commentId", requireAuth, CommentController.updateComment);
router.delete("/comments/:commentId", requireAuth, CommentController.deleteComment);
router.get("/comments/:postId", CommentController.listComments);

module.exports = router;
