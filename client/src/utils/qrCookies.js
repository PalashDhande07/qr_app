export const USER_COOKIE_NAME = 'qr_studio_uid';
export const QR_COOKIE_NAME = 'qr_studio_qrs';

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year
const MAX_COOKIE_VALUE_LENGTH = 3400;

function getCookie(name) {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const pairs = document.cookie.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      const raw = pair.slice(idx + 1).trim();
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    }
  }
  return null;
}

function setCookie(name, value, maxAgeSeconds = COOKIE_MAX_AGE) {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
}

function generateClientUid() {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 18)}`;
}

/**
 * Ensures the browser holds a persistent per-user cookie ID (qr_studio_uid).
 */
export function ensureUserCookie() {
  const existing = getCookie(USER_COOKIE_NAME);
  if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
    return existing;
  }
  const uid = generateClientUid();
  setCookie(USER_COOKIE_NAME, uid);
  return uid;
}

/**
 * Stores compact metadata of the user's generated QR codes in browser cookies
 * while staying safely under the 4 KB per-cookie browser limit.
 */
export function saveQrsToCookie(records = []) {
  const compact = records.map((item) => ({
    id: item._id,
    shortCode: item.shortCode,
    type: item.type,
    title: String(item.title || '').slice(0, 48),
    targetUrl: String(item.targetUrl || '').slice(0, 180),
    createdAt: item.createdAt,
  }));

  while (compact.length > 0) {
    const serialized = JSON.stringify(compact);
    if (encodeURIComponent(serialized).length <= MAX_COOKIE_VALUE_LENGTH) {
      setCookie(QR_COOKIE_NAME, serialized);
      return compact;
    }
    compact.pop();
  }

  setCookie(QR_COOKIE_NAME, '[]');
  return [];
}

export function readQrsFromCookie() {
  const raw = getCookie(QR_COOKIE_NAME);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
