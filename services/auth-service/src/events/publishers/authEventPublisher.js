const { getChannel } = require("../../config/rabbitmq");

const EXCHANGE = "auth.events";

/**
 * This is the publisher that Phase 4's User Service consumer has been
 * waiting for since it was built - closing the async registration loop
 * designed back in Phase 4.
 */
async function publishUserRegistered({ userId, username, email }) {
  const channel = getChannel();
  const message = Buffer.from(
    JSON.stringify({ userId, username, email, emittedAt: new Date().toISOString() })
  );

  channel.publish(EXCHANGE, "auth.user.registered", message, {
    persistent: true,
    contentType: "application/json",
  });
}

module.exports = { publishUserRegistered };
