const { v2: cloudinary } = require('cloudinary');

const PLACEHOLDER_VALUES = new Set([
  '',
  'your_cloud_name',
  'your_api_key',
  'your_api_secret',
]);

function isCloudinaryConfigured() {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();

  return (
    !PLACEHOLDER_VALUES.has(cloudName) &&
    !PLACEHOLDER_VALUES.has(apiKey) &&
    !PLACEHOLDER_VALUES.has(apiSecret)
  );
}

function configureCloudinary() {
  if (!isCloudinaryConfigured()) {
    return false;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });

  return true;
}

/**
 * Upload an image buffer directly to Cloudinary via stream.
 * @param {Buffer} fileBuffer
 * @param {{ originalName?: string, folder?: string }} options
 */
function uploadImageBuffer(fileBuffer, options = {}) {
  if (!configureCloudinary()) {
    const err = new Error(
      'Cloudinary credentials are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env.'
    );
    err.statusCode = 503;
    err.code = 'CLOUDINARY_NOT_CONFIGURED';
    return Promise.reject(err);
  }

  const folder = (options.folder || process.env.CLOUDINARY_FOLDER || 'qr-studio/photos').trim();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error) {
          const uploadErr = new Error(error.message || 'Failed to upload image to Cloudinary.');
          uploadErr.statusCode = 502;
          uploadErr.code = 'CLOUDINARY_UPLOAD_FAILED';
          return reject(uploadErr);
        }

        return resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        });
      }
    );

    uploadStream.end(fileBuffer);
  });
}

/**
 * Delete an asset from Cloudinary by public ID.
 * Swallows missing/already-deleted errors so DB cleanup can proceed.
 */
async function deleteCloudinaryAsset(publicId) {
  if (!publicId || !configureCloudinary()) {
    return null;
  }

  try {
    return await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (error) {
    console.warn(`[Cloudinary] Failed to delete asset ${publicId}:`, error.message);
    return null;
  }
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  configureCloudinary,
  uploadImageBuffer,
  deleteCloudinaryAsset,
};
