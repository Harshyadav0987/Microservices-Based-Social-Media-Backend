const express = require("express");
const multer = require("multer");
const MediaController = require("../controllers/MediaController");
const requireAuth = require("../middlewares/requireAuth");

const router = express.Router();

// Configure multer in-memory storage (keeping file in buffers for stream processing)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // Limit uploads to 10MB max
  },
});

router.post("/upload", requireAuth, upload.single("file"), MediaController.uploadSingle);

module.exports = router;
