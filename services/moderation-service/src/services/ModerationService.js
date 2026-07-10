const { v4: uuidv4 } = require("uuid");
const ModerationRepository = require("../repositories/ModerationRepository");
const { publishModerationDecision } = require("../events/publishers/moderationEventPublisher");
const NotFoundError = require("../errors/NotFoundError");

const BANNED_KEYWORDS = ["spam", "scam", "violence", "abuse", "hate speech"];
const FLAGGED_KEYWORDS = ["crypto", "free money", "win", "investment"];

class ModerationService {
  /**
   * Automatically moderates a piece of content (Post or Story) based on keyword matching.
   */
  async moderateContent(contentId, contentType, userId, contentText = "", mediaUrl = "", mediaType = "") {
    // 1. Analyze content text
    let status = "APPROVED";
    const lowerText = contentText.toLowerCase();

    const containsBanned = BANNED_KEYWORDS.some((kw) => lowerText.includes(kw));
    const containsFlagged = FLAGGED_KEYWORDS.some((kw) => lowerText.includes(kw));

    if (containsBanned) {
      status = "REJECTED";
    } else if (containsFlagged) {
      status = "FLAGGED";
    }

    // Check if moderation log already exists (for updates)
    let log = await ModerationRepository.findByContentId(contentId);

    if (log) {
      log.content = contentText;
      log.mediaUrl = mediaUrl;
      log.mediaType = mediaType;
      log.status = status;
      log.updatedAt = new Date();
    } else {
      log = {
        _id: uuidv4(),
        contentId,
        contentType,
        userId,
        content: contentText,
        mediaUrl,
        mediaType,
        status,
        moderatorNotes: "",
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }

    // 2. Persist audit log
    await ModerationRepository.saveLog(log);
    console.log(`[moderation-service] Content ${contentId} auto-audited as: ${status}`);

    // 3. Broadcast decision event
    await publishModerationDecision({
      contentId,
      contentType,
      userId,
      status,
    });

    return log;
  }

  /**
   * Overrides an automatic decision (used for manual reviews on FLAGGED content).
   */
  async overrideDecision(contentId, action, moderatorNotes = "") {
    const log = await ModerationRepository.findByContentId(contentId);
    if (!log) {
      throw new NotFoundError(`Moderation record not found for content ID: ${contentId}`);
    }

    const newStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";
    log.status = newStatus;
    log.moderatorNotes = moderatorNotes;
    log.updatedAt = new Date();

    await ModerationRepository.saveLog(log);
    console.log(`[moderation-service] Content ${contentId} manually overridden to: ${newStatus}`);

    // Broadcast updated decision
    await publishModerationDecision({
      contentId,
      contentType: log.contentType,
      userId: log.userId,
      status: newStatus,
    });

    return log;
  }

  async listFlagged() {
    return ModerationRepository.listFlaggedLogs();
  }
}

module.exports = new ModerationService();
