const mongoose = require("mongoose");

/**
 * MediaLog Schema:
 * Tracks media uploads (either locally stored or routed to Cloudinary).
 */
const mediaLogSchema = new mongoose.Schema({
  _id: {
    type: String, // UUID String
    required: true,
  },
  userId: {
    type: String,
    required: true,
    index: true,
  },
  url: {
    type: String,
    required: true,
  },
  publicId: {
    type: String, // Cloudinary asset public ID (for deletions/management)
    default: "",
  },
  provider: {
    type: String,
    enum: ["LOCAL", "CLOUDINARY"],
    required: true,
  },
  size: {
    type: Number, // File size in bytes
  },
  mimeType: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("MediaLog", mediaLogSchema);
