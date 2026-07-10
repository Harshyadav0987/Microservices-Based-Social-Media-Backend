const SearchRepository = require("../repositories/SearchRepository");

class SearchService {
  async search(query, { limit = 20, page = 1 } = {}) {
    const skip = (page - 1) * limit;
    return SearchRepository.searchPosts(query, { limit, skip });
  }
}

module.exports = new SearchService();
