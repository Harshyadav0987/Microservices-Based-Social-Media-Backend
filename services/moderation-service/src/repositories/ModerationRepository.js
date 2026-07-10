const ModerationLog = require("../models/ModerationLog");

class ModerationRepository {
  async saveLog(logData) {
    return ModerationLog.findOneAndUpdate(
      { _id: logData._id },
      { $set: logData },
      { upsert: true, new: true }
    );
  }

  async findByContentId(contentId) {
    return ModerationLog.findOne({ contentId }).lean();
  }

  async listFlaggedLogs() {
    return ModerationLog.find({ status: "FLAGGED" })
      .sort({ createdAt: -1 })
      .lean();
  }
}

module.exports = new ModerationRepository();
