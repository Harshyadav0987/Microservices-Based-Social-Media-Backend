const MediaLog = require("../models/MediaLog");

class MediaRepository {
  async saveLog(data) {
    return MediaLog.findOneAndUpdate(
      { _id: data._id },
      { $set: data },
      { upsert: true, new: true }
    );
  }
}

module.exports = new MediaRepository();
