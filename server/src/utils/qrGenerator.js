const crypto = require('crypto');
const QRCode = require('qrcode');

const ALLOWED_ERROR_LEVELS = new Set(['L', 'M', 'Q', 'H']);
const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function createAppError(message, statusCode = 400, code = 'BAD_REQUEST') {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

/**
 * Normalize and validate an external HTTP/HTTPS link.
 */
function normalizeAndValidateUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    throw createAppError('Please provide a valid URL.', 400, 'INVALID_URL');
  }

  let candidate = rawUrl.trim();
  if (/^(javascript|data|vbscript|file):/i.test(candidate)) {
    throw createAppError('Only http:// and https:// links are supported.', 400, 'UNSUPPORTED_PROTOCOL');
  }
  if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw createAppError('The provided link is not a valid URL.', 400, 'INVALID_URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw createAppError('Only http:// and https:// links are supported.', 400, 'UNSUPPORTED_PROTOCOL');
  }

  return parsed.toString();
}

function generateShortCode() {
  return crypto.randomBytes(6).toString('base64url');
}

function buildQrOptions(options = {}) {
  const foregroundColor = HEX_COLOR_RE.test(options.foregroundColor || '')
    ? options.foregroundColor
    : '#0F172A';

  const backgroundColor = HEX_COLOR_RE.test(options.backgroundColor || '')
    ? options.backgroundColor
    : '#FFFFFF';

  const parsedWidth = Number(options.width);
  const width = Number.isFinite(parsedWidth)
    ? Math.min(1024, Math.max(160, Math.round(parsedWidth)))
    : 400;

  const parsedMargin = Number(options.margin);
  const margin = Number.isFinite(parsedMargin)
    ? Math.min(8, Math.max(0, Math.round(parsedMargin)))
    : 2;

  const ecl = String(options.errorCorrectionLevel || 'M').toUpperCase();
  const errorCorrectionLevel = ALLOWED_ERROR_LEVELS.has(ecl) ? ecl : 'M';

  return {
    foregroundColor,
    backgroundColor,
    width,
    margin,
    errorCorrectionLevel,
  };
}

function toLibraryOptions(qrOpts) {
  return {
    width: qrOpts.width,
    margin: qrOpts.margin,
    errorCorrectionLevel: qrOpts.errorCorrectionLevel,
    color: {
      dark: qrOpts.foregroundColor,
      light: qrOpts.backgroundColor,
    },
  };
}

async function generateQrDataUrl(targetValue, options = {}) {
  const qrOpts = buildQrOptions(options);
  return QRCode.toDataURL(targetValue, toLibraryOptions(qrOpts));
}

async function generateQrBuffer(targetValue, options = {}) {
  const qrOpts = buildQrOptions(options);
  return QRCode.toBuffer(targetValue, {
    ...toLibraryOptions(qrOpts),
    type: 'png',
  });
}

async function generateQrSvg(targetValue, options = {}) {
  const qrOpts = buildQrOptions(options);
  return QRCode.toString(targetValue, {
    ...toLibraryOptions(qrOpts),
    type: 'svg',
  });
}

module.exports = {
  createAppError,
  normalizeAndValidateUrl,
  generateShortCode,
  buildQrOptions,
  generateQrDataUrl,
  generateQrBuffer,
  generateQrSvg,
};
