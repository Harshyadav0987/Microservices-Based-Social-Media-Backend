const { getChannel } = require("../../config/rabbitmq");
const UserRepository = require("../../repositories/UserRepository");

const QUEUE = "user-service.auth-registered.q";
const MAX_RETRIES = 5; // matches the "how many redeliveries before parking for human review" discussion from Phase 3

/**
 * Consumes the UserRegistered event published by Auth Service (Phase 5)
 * and creates the corresponding profile document here.
 *
 * IDEMPOTENCY: RabbitMQ guarantees at-least-once delivery (Phase 3), which
 * means this handler WILL occasionally receive the same event twice (e.g.
 * if an ack is lost after processing but before RabbitMQ receives it).
 * We handle this by treating "user already exists" as a successful no-op
 * rather than an error - reprocessing the same UserRegistered event must
 * be safe to run any number of times without side effects.
 */
async function startUserRegisteredConsumer() {
  const channel = getChannel();
  await channel.prefetch(10); // limit unacked messages per consumer - prevents one slow consumer instance from hoarding the whole queue

  channel.consume(QUEUE, async (msg) => {
    if (!msg) return;

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch (err) {
      console.error("[user-service] Malformed UserRegistered message, sending to DLQ directly:", err.message);
      // Malformed JSON will never succeed on retry - skip the retry loop
      // entirely and go straight to the parking-lot DLQ.
      channel.sendToQueue("user-service.auth-registered.dlq", msg.content);
      channel.ack(msg);
      return;
    }

    const { userId, username } = payload;

    try {
      const exists = await UserRepository.existsById(userId);
      if (!exists) {
        await UserRepository.create({
          _id: userId,
          username,
        });
        console.log(`[user-service] Profile created for user ${userId} (${username})`);
      } else {
        console.log(`[user-service] Profile for ${userId} already exists - idempotent no-op`);
      }

      channel.ack(msg);
    } catch (err) {
      console.error(`[user-service] Failed to process UserRegistered for ${userId}:`, err.message);

      const deathCount = getDeathCount(msg);

      if (deathCount >= MAX_RETRIES) {
        console.error(
          `[user-service] Max retries exceeded for ${userId} - routing to DLQ for manual review`
        );
        channel.sendToQueue("user-service.auth-registered.dlq", msg.content, { persistent: true });
        channel.ack(msg); // ack the original - it's now safely parked in the DLQ, not lost
      } else {
        // nack without requeue - this triggers the queue's
        // x-dead-letter-exchange, sending it to the retry queue where it
        // waits out its TTL before automatically coming back here.
        channel.nack(msg, false, false);
      }
    }
  });

  console.log(`[user-service] Consuming ${QUEUE}`);
}

/**
 * RabbitMQ attaches an "x-death" header array that grows every time a
 * message is dead-lettered, letting us count how many times this specific
 * message has already been retried without maintaining our own counter.
 */
function getDeathCount(msg) {
  const xDeath = msg.properties?.headers?.["x-death"];
  if (!xDeath || !Array.isArray(xDeath)) return 0;
  return xDeath.reduce((sum, entry) => sum + (entry.count || 0), 0);
}

module.exports = { startUserRegisteredConsumer };
