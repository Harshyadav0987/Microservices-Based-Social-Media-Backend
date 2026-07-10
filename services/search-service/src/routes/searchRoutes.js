const express = require("express");
const SearchController = require("../controllers/SearchController");
const requireAuth = require("../middlewares/requireAuth");

const router = express.Router();

/**
 * Endpoints for search engine queries.
 * Queries require user authentication context.
 */
router.get("/posts", requireAuth, SearchController.searchPosts);

module.exports = router;
