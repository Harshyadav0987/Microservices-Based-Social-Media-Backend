const { getChannel } = require("../../config/rabbitmq");

const EXCHANGE = "engagement.events";

/**
 * Publishes events to the "engagement.events" topic exchange.
 * Used to notify other services (e.g. Feed rank calculations, Notification Service).
 */
async function publish(routingKey, payload) {
  try {
    const channel = getChannel();
    const message = Buffer.from(
      JSON.stringify({ ...payload, emittedAt: new Date().toISOString() })
    );

    channel.publish(EXCHANGE, routingKey, message, {
      persistent: true,
      contentType: "application/json",
    });
  } catch (err) {
    console.error(`[engagement-service] Failed to publish event to key ${routingKey}:`, err.message);
  }
}

async function publishLikeCreated({ postId, userId, authorId, targetType }) {
  return publish("engagement.like.created", { postId, userId, authorId, targetType });
}

async function publishLikeDeleted({ postId, userId, authorId, targetType }) {
  return publish("engagement.like.deleted", { postId, userId, authorId, targetType });
}

async function publishCommentCreated({ commentId, postId, userId, authorId, content }) {
  return publish("engagement.comment.created", { commentId, postId, userId, authorId, content });
}

async function publishCommentDeleted({ commentId, postId, userId, authorId }) {
  return publish("engagement.comment.deleted", { commentId, postId, userId, authorId });
}

module.exports = {
  publishLikeCreated,
  publishLikeDeleted,
  publishCommentCreated,
  publishCommentDeleted,
};
