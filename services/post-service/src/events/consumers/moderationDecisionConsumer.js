const { getChannel } = require("../../config/rabbitmq");
const PostRepository = require("../../repositories/PostRepository");

const QUEUE = "post-service.moderation-decision.q";
const RETRY_QUEUE = "post-service.moderation-decision.retry.q";
const DLQ = "post-service.moderation-decision.dlq";
const MAX_RETRIES = 5;

/**
 * Consumes moderation decisions published by the Moderation Service.
 * Updates post database record status to APPROVED, REJECTED, or FLAGGED.
 *
 * IDEMPOTENCY: If the message is delivered multiple times, we run the database
 * update status which is inherently idempotent.
 */
async function startModerationDecisionConsumer() {
  const channel = getChannel();
  await channel.prefetch(10); // Prevent consumer from hoarding the queue

  channel.consume(QUEUE, async (msg) => {
    if (!msg) return;

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch (err) {
      console.error(
        "[post-service] Malformed moderation decision event, routing to DLQ directly:",
        err.message
      );
      channel.sendToQueue(DLQ, msg.content, { persistent: true });
      channel.ack(msg);
      return;
    }

    const { postId } = payload;
    const routingKey = msg.fields?.routingKey || "";
    
    // Extract status from routing key or payload
    let status;
    if (routingKey.endsWith(".approved")) {
      status = "APPROVED";
    } else if (routingKey.endsWith(".rejected")) {
      status = "REJECTED";
    } else if (routingKey.endsWith(".flagged") || routingKey.endsWith(".flaggedForManualReview")) {
      status = "FLAGGED";
    } else {
      status = payload.status || payload.moderationStatus;
    }

    if (!postId || !status) {
      console.error("[post-service] Missing postId or status in moderation event, routing to DLQ:", payload);
      channel.sendToQueue(DLQ, msg.content, { persistent: true });
      channel.ack(msg);
      return;
    }

    try {
      const post = await PostRepository.updateStatus(postId, status);
      if (!post) {
        // If the post isn't in MongoDB yet, it could be a replication lag or race.
        // We throw an error to trigger retries.
        throw new Error(`Post with ID ${postId} not found in database`);
      }

      console.log(`[post-service] Post ${postId} moderation status updated to ${status}`);
      channel.ack(msg);
    } catch (err) {
      console.error(
        `[post-service] Error processing moderation decision for post ${postId}:`,
        err.message
      );

      const deathCount = getDeathCount(msg);

      if (deathCount >= MAX_RETRIES) {
        console.error(
          `[post-service] Max retries (${MAX_RETRIES}) reached for post ${postId} - parking in DLQ`
        );
        channel.sendToQueue(DLQ, msg.content, { persistent: true });
        channel.ack(msg);
      } else {
        // nack without requeue triggers dead-letter exchange (routing to the retry queue)
        channel.nack(msg, false, false);
      }
    }
  });

  console.log(`[post-service] Consuming ${QUEUE}`);
}

function getDeathCount(msg) {
  const xDeath = msg.properties?.headers?.["x-death"];
  if (!xDeath || !Array.isArray(xDeath)) return 0;
  return xDeath.reduce((sum, entry) => sum + (entry.count || 0), 0);
}

module.exports = { startModerationDecisionConsumer };
