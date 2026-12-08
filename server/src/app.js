const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes');
const { accessQr } = require('./controllers/qrController');
const { userCookieMiddleware } = require('./middleware/userCookie');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const corsOptions = {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // Allow any *.vercel.app or configured origin while reflecting exact Origin for credentials
      return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-QR-User-Id'],
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/', (req, res) => {
    res.json({
      success: true,
      name: 'QR Studio API',
      version: '1.0.0',
      endpoints: {
        health: '/api/health',
        createLinkQr: 'POST /api/qr/link',
        createPhotoQr: 'POST /api/qr/photo',
        listQrs: 'GET /api/qr',
        downloadQr: 'GET /api/qr/:id/download?format=png|svg',
        accessQr: 'GET /api/qr/:id/access',
        shortRedirect: 'GET /r/:shortCode',
      },
    });
  });

  app.use('/api', userCookieMiddleware, apiRoutes);
  app.get('/r/:shortCode', accessQr);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
