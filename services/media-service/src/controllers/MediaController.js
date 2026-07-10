const MediaService = require("../services/MediaService");
const ValidationError = require("../errors/ValidationError");

class MediaController {
  async uploadSingle(req, res, next) {
    try {
      if (!req.file) {
        throw new ValidationError("Please provide a file to upload");
      }

      const log = await MediaService.uploadFile(req.userId, req.file);
      res.status(201).json({
        success: true,
        data: log,
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new MediaController();
