const { getChannel } = require("../../config/rabbitmq");

const EXCHANGE = "content.events";

/**
 * Publishes events to the "content.events" topic exchange.
 * Downstream services (like Moderation Service) bind their own queues
 * to this exchange, allowing loose coupling and physical isolation.
 */
async function publish(routingKey, payload) {
  const channel = getChannel();
  const message = Buffer.from(
    JSON.stringify({ ...payload, emittedAt: new Date().toISOString() })
  );

  channel.publish(EXCHANGE, routingKey, message, {
    persistent: true, // Survive broker restarts
    contentType: "application/json",
  });
}

async function publishPostCreated(post) {
  return publish("content.post.created", {
    postId: post._id.toString(),
    userId: post.userId,
    content: post.content,
    mediaUrl: post.mediaUrl,
    mediaType: post.mediaType,
  });
}

async function publishPostUpdated(post) {
  return publish("content.post.updated", {
    postId: post._id.toString(),
    userId: post.userId,
    content: post.content,
    mediaUrl: post.mediaUrl,
    mediaType: post.mediaType,
  });
}

async function publishPostDeleted(postId, userId) {
  return publish("content.post.deleted", {
    postId,
    userId,
  });
}

module.exports = {
  publishPostCreated,
  publishPostUpdated,
  publishPostDeleted,
};
