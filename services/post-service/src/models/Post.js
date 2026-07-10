const mongoose = require("mongoose");

/**
 * DATABASE DESIGN & TRADE-OFFS:
 * 
 * 1. Relationships:
 *    - `userId` is stored as a simple String (UUID) rather than a Mongoose ObjectId ref.
 *      This maintains strict boundary insulation between user-db and post-db. We do not
 *      use DB-level foreign keys across microservices.
 * 
 * 2. Indexes:
 *    - `{ userId: 1, createdAt: -1 }`: Compound index optimized for fetching a user's
 *      profile post feed sorted newest-to-oldest.
 *    - `{ moderationStatus: 1, createdAt: -1 }`: Compound index for feed generators
 *      and public APIs that fetch only APPROVED posts chronologically.
 * 
 * 3. Scaling & Sharding:
 *    - If sharding is needed, the sharding key would be `userId`. This ensures all posts
 *      created by the same user land in the same database partition/shard, allowing profile
 *      feed aggregation queries to run locally within a shard rather than scatter-gathering
 *      across the cluster.
 */
const postSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true, // indexed individually as backup, but compound index below is primary
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2200, // standard caption cap
    },
    mediaUrl: {
      type: String,
      trim: true,
    },
    mediaType: {
      type: String,
      enum: ["IMAGE", "VIDEO"],
      uppercase: true,
    },
    moderationStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "FLAGGED"],
      default: "PENDING",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for user profile query paths: (GET /posts?userId=XYZ)
postSchema.index({ userId: 1, createdAt: -1 });

// Compound index for public feeds (filtering out pending/flagged/rejected posts)
postSchema.index({ moderationStatus: 1, createdAt: -1 });

module.exports = mongoose.model("Post", postSchema);
