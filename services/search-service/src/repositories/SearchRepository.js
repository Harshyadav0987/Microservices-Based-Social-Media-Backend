const Post = require("../models/Post");

class SearchRepository {
  async savePost(postData) {
    return Post.findOneAndUpdate(
      { _id: postData._id },
      { $set: postData },
      { upsert: true, new: true }
    );
  }

  async deletePost(postId) {
    return Post.deleteOne({ _id: postId });
  }

  async findById(postId) {
    return Post.findById(postId).lean();
  }

  /**
   * Performs a native MongoDB full-text search against the text index.
   * Project metadata fields and sort by relevancy score.
   */
  async searchPosts(query, { limit = 20, skip = 0 } = {}) {
    const filter = {
      isApproved: true,
      $text: { $search: query },
    };

    return Post.find(filter, {
      score: { $meta: "textScore" },
    })
      .sort({ score: { $meta: "textScore" } })
      .skip(skip)
      .limit(limit)
      .lean();
  }
}

module.exports = new SearchRepository();
