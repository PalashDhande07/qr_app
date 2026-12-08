const multer = require('multer');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

function errorHandler(err, req, res, _next) {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Photo exceeds the 10 MB maximum file size.'
        : err.message;
    return res.status(400).json({
      success: false,
      code: err.code || 'UPLOAD_ERROR',
      message,
    });
  }

  const statusCode = err.statusCode || (err.name === 'ValidationError' ? 400 : 500);
  const code = err.code || 'INTERNAL_ERROR';
  const message = err.message || 'An unexpected server error occurred.';

  if (statusCode >= 500) {
    console.error(`[Error] ${code}:`, err);
  }

  return res.status(statusCode).json({
    success: false,
    code,
    message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
