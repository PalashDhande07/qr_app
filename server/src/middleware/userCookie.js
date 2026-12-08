const crypto = require('crypto');

const USER_COOKIE_NAME = 'qr_studio_uid';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year
const VALID_UID_RE = /^[a-zA-Z0-9_-]{8,64}$/;

function parseCookies(cookieHeader = '') {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') {
    return cookies;
  }

  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }
  return cookies;
}

/**
 * Ensures every browser user has a stable qr_studio_uid cookie so generated QR codes
 * are isolated per user/browser session.
 */
function userCookieMiddleware(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  let userId = cookies[USER_COOKIE_NAME];

  if (!userId || !VALID_UID_RE.test(userId)) {
    userId = crypto.randomBytes(16).toString('hex');
    const isProd = process.env.NODE_ENV === 'production';
    const cookieParts = [
      `${USER_COOKIE_NAME}=${encodeURIComponent(userId)}`,
      'Path=/',
      `Max-Age=${COOKIE_MAX_AGE_SECONDS}`,
      'SameSite=Lax',
    ];
    if (isProd) {
      cookieParts.push('Secure');
    }
    res.setHeader('Set-Cookie', cookieParts.join('; '));
  }

  req.userId = userId;
  next();
}

module.exports = {
  USER_COOKIE_NAME,
  parseCookies,
  userCookieMiddleware,
};
