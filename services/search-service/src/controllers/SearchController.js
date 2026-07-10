const SearchService = require("../services/SearchService");
const { searchQuerySchema } = require("../validation/searchValidation");
const ValidationError = require("../errors/ValidationError");

class SearchController {
  async searchPosts(req, res, next) {
    try {
      const { error, value } = searchQuerySchema.validate(req.query);
      if (error) throw new ValidationError(error.details[0].message);

      const results = await SearchService.search(value.q, value);
      res.status(200).json({ success: true, data: results });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new SearchController();
