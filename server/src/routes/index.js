const express = require('express');
const qrRoutes = require('./qrRoutes');
const { isDbConnected } = require('../config/db');
const { isCloudinaryConfigured } = require('../config/cloudinary');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    database: isDbConnected() ? 'mongodb' : 'local-fallback',
    cloudinaryConfigured: isCloudinaryConfigured(),
    timestamp: new Date().toISOString(),
  });
});

router.use('/qr', qrRoutes);

module.exports = router;
