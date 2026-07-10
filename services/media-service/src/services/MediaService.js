const cloudinary = require("cloudinary").v2;
const { v4: uuidv4 } = require("uuid");
const fs = require("fs");
const path = require("path");
const MediaRepository = require("../repositories/MediaRepository");

// Verify if Cloudinary configuration is provided
const isCloudinaryConfigured = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log("[media-service] Cloudinary credentials loaded successfully.");
} else {
  console.log(
    "[media-service] Cloudinary credentials not configured. Using local storage fallback."
  );
}

class MediaService {
  /**
   * Uploads file to Cloudinary (cloud) or public static directory (local disk fallback)
   */
  async uploadFile(userId, file) {
    const fileId = uuidv4();
    const mimeType = file.mimetype;
    const size = file.size;

    if (isCloudinaryConfigured) {
      console.log("[media-service] Directing file stream to Cloudinary...");
      return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          { folder: "social_media_platform" },
          async (error, result) => {
            if (error) {
              console.error("[media-service] Cloudinary upload error:", error);
              return reject(new Error("Cloudinary upload failed: " + error.message));
            }

            const mediaData = {
              _id: fileId,
              userId,
              url: result.secure_url,
              publicId: result.public_id,
              provider: "CLOUDINARY",
              size,
              mimeType,
            };

            const log = await MediaRepository.saveLog(mediaData);
            resolve(log);
          }
        );
        uploadStream.end(file.buffer);
      });
    } else {
      console.log("[media-service] Executing local storage write...");
      const uploadDir = path.join(__dirname, "../../public/uploads");
      
      // Ensure target directory exists
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      const fileExtension = path.extname(file.originalname);
      const filename = `${fileId}${fileExtension}`;
      const destPath = path.join(uploadDir, filename);

      fs.writeFileSync(destPath, file.buffer);

      // Gateway strips '/api/media' prefix and passes routing to media-service.
      // Hence, file URL needs '/api/media/uploads/filename' matching public route pass.
      const localBaseUrl = process.env.LOCAL_MEDIA_BASE_URL || "http://localhost:8080/api/media";
      const fileUrl = `${localBaseUrl}/uploads/${filename}`;

      const mediaData = {
        _id: fileId,
        userId,
        url: fileUrl,
        publicId: "",
        provider: "LOCAL",
        size,
        mimeType,
      };

      const log = await MediaRepository.saveLog(mediaData);
      return log;
    }
  }
}

module.exports = new MediaService();
