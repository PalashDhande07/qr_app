const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const createApp = require('./src/app');
const { connectDatabase } = require('./src/config/db');
const { configureCloudinary, isCloudinaryConfigured } = require('./src/config/cloudinary');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  await connectDatabase();
  configureCloudinary();

  if (!isCloudinaryConfigured()) {
    console.warn(
      '[Cloudinary] Credentials are not set in server/.env. Photo-to-QR uploads will require CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
  } else {
    console.log('[Cloudinary] Configured and ready for photo uploads.');
  }

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[Server] QR Studio API listening on http://localhost:${PORT}`);
  });
}

startServer();
