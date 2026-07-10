const { getChannel } = require("../../config/rabbitmq");
const NotificationRepository = require("../../repositories/NotificationRepository");

const QUEUE = "notification.events.q";
const DLQ = "notification.events.dlq";
const MAX_RETRIES = 5;

/**
 * Consumes follows, likes, comments, and moderation alert events from RabbitMQ.
 * Formats notification display templates and stores them in MongoDB.
 */
async function startNotificationConsumer() {
  const channel = getChannel();
  await channel.prefetch(10);

  channel.consume(QUEUE, async (msg) => {
    if (!msg) return;

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch (err) {
      console.error("[notification-service] Malformed message body, routing to DLQ:", err.message);
      channel.sendToQueue(DLQ, msg.content, { persistent: true });
      channel.ack(msg);
      return;
    }

    const routingKey = msg.fields?.routingKey || "";
    console.log(`[notification-service] Consumed event: ${routingKey}`);

    try {
      let recipientId;
      let senderId = null;
      let type;
      let targetId = null;
      let content = "";

      if (routingKey === "user.followed") {
        const { followerId, followingId } = payload;
        recipientId = followingId;
        senderId = followerId;
        type = "FOLLOW";
        content = "Someone started following you.";
      } 
      
      else if (routingKey === "engagement.like.created") {
        const { postId, userId, authorId, targetType } = payload;
        recipientId = authorId;
        senderId = userId;
        type = "LIKE";
        targetId = postId;
        content = targetType === "COMMENT" 
          ? "Someone liked your comment." 
          : "Someone liked your post.";
      } 
      
      else if (routingKey === "engagement.comment.created") {
        const { postId, userId, authorId, content: commentText } = payload;
        recipientId = authorId;
        senderId = userId;
        type = "COMMENT";
        targetId = postId;
        
        const snippet = commentText.length > 30 
          ? `${commentText.substring(0, 30)}...` 
          : commentText;
        content = `Someone commented on your post: "${snippet}"`;
      } 
      
      else if (routingKey.startsWith("moderation.")) {
        const { postId, userId } = payload;
        recipientId = userId;
        type = "MODERATION_ALERT";
        targetId = postId;
        
        if (routingKey.endsWith(".rejected")) {
          content = "Your post was rejected due to content moderation policy.";
        } else if (routingKey.endsWith(".flagged")) {
          content = "Your post has been flagged for manual review.";
        }
      }

      // Check if we successfully mapped the notification parameters
      if (recipientId && content) {
        // Prevent users from receiving notifications for self-actions
        if (recipientId !== senderId) {
          await NotificationRepository.create({
            recipientId,
            senderId,
            type,
            targetId,
            content,
            isRead: false,
          });
          console.log(`[notification-service] Saved notification for user ${recipientId} (${type})`);
        } else {
          console.log(`[notification-service] Action by self (${recipientId}) - skipping notification`);
        }
      } else {
        console.warn(`[notification-service] Unrecognized event mapping logic for routingKey: ${routingKey}`);
      }

      channel.ack(msg);
    } catch (err) {
      console.error(`[notification-service] Error processing notification event (${routingKey}):`, err.message);

      const deathCount = getDeathCount(msg);

      if (deathCount >= MAX_RETRIES) {
        console.error(
          `[notification-service] Max retries reached for event (${routingKey}) - routing to DLQ`
        );
        channel.sendToQueue(DLQ, msg.content, { persistent: true });
        channel.ack(msg);
      } else {
        channel.nack(msg, false, false);
      }
    }
  });

  console.log(`[notification-service] Consuming ${QUEUE}`);
}

function getDeathCount(msg) {
  const xDeath = msg.properties?.headers?.["x-death"];
  if (!xDeath || !Array.isArray(xDeath)) return 0;
  return xDeath.reduce((sum, entry) => sum + (entry.count || 0), 0);
}

module.exports = { startNotificationConsumer };
