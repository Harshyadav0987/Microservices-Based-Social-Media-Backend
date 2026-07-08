const { getChannel } = require("../../config/rabbitmq");

const EXCHANGE = "user.events";

/**
 * Publishes to the "user.events" topic exchange declared in Phase 3's
 * definitions.json. Consumers (Feed Service for ranking signals,
 * Notification Service for "X started following you") bind their own
 * queues to this exchange independently - this publisher has zero
 * knowledge of who's listening, which is the whole point of topic-based
 * pub/sub.
 */
async function publish(routingKey, payload) {
  const channel = getChannel();
  const message = Buffer.from(
    JSON.stringify({ ...payload, emittedAt: new Date().toISOString() })
  );

  channel.publish(EXCHANGE, routingKey, message, {
    persistent: true, // survive a broker restart - don't lose the event
    contentType: "application/json",
  });
}

async function publishUserFollowed({ followerId, followingId }) {
  return publish("user.followed", { followerId, followingId });
}

async function publishUserUnfollowed({ followerId, followingId }) {
  return publish("user.unfollowed", { followerId, followingId });
}

module.exports = { publishUserFollowed, publishUserUnfollowed };
