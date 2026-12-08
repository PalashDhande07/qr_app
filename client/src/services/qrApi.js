import { ensureUserCookie } from '../utils/qrCookies';

function resolveApiBase() {
  const configured = (process.env.REACT_APP_API_URL || '').trim().replace(/\/$/, '');
  const isBrowserLocal =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const pointsToLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured);

  if (configured && (isBrowserLocal || !pointsToLocalhost)) {
    return configured;
  }

  return isBrowserLocal ? 'http://localhost:5000' : '';
}

const API_BASE = resolveApiBase();

async function parseJsonResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  let payload = null;
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    if (!API_BASE && response.status === 404) {
      throw new Error(
        'Backend API is not connected. Deploy the server folder and set REACT_APP_API_URL in your Vercel Environment Variables.'
      );
    }
    const message =
      (payload && payload.message) || `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.code = payload && payload.code;
    throw err;
  }

  if (!payload) {
    throw new Error(
      'Backend API returned a non-JSON response. Check that REACT_APP_API_URL points to your deployed backend server.'
    );
  }

  return payload;
}

function withUserHeaders(extraHeaders = {}) {
  const uid = ensureUserCookie();
  return {
    'X-QR-User-Id': uid,
    ...extraHeaders,
  };
}

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/api/health`, {
    credentials: 'include',
    headers: withUserHeaders(),
  });
  return parseJsonResponse(res);
}

export async function fetchQrList({ type = 'all', search = '' } = {}) {
  const params = new URLSearchParams();
  if (type && type !== 'all') params.set('type', type);
  if (search.trim()) params.set('search', search.trim());

  const query = params.toString();
  const res = await fetch(`${API_BASE}/api/qr${query ? `?${query}` : ''}`, {
    credentials: 'include',
    headers: withUserHeaders(),
  });
  return parseJsonResponse(res);
}

export async function createLinkQr({
  url,
  title,
  foregroundColor,
  backgroundColor,
  width,
  errorCorrectionLevel,
}) {
  const res = await fetch(`${API_BASE}/api/qr/link`, {
    method: 'POST',
    credentials: 'include',
    headers: withUserHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      url,
      title,
      foregroundColor,
      backgroundColor,
      width,
      errorCorrectionLevel,
    }),
  });
  return parseJsonResponse(res);
}

export async function createPhotoQr({
  file,
  title,
  foregroundColor,
  backgroundColor,
  width,
  errorCorrectionLevel,
}) {
  const formData = new FormData();
  formData.append('photo', file);
  if (title && title.trim()) formData.append('title', title.trim());
  if (foregroundColor) formData.append('foregroundColor', foregroundColor);
  if (backgroundColor) formData.append('backgroundColor', backgroundColor);
  if (width) formData.append('width', String(width));
  if (errorCorrectionLevel) formData.append('errorCorrectionLevel', errorCorrectionLevel);

  const res = await fetch(`${API_BASE}/api/qr/photo`, {
    method: 'POST',
    credentials: 'include',
    headers: withUserHeaders(),
    body: formData,
  });
  return parseJsonResponse(res);
}

export async function deleteQr(id) {
  const res = await fetch(`${API_BASE}/api/qr/${id}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: withUserHeaders(),
  });
  return parseJsonResponse(res);
}

export function getDownloadUrl(id, format = 'png', size = 600) {
  return `${API_BASE}/api/qr/${id}/download?format=${format}&size=${size}`;
}

export function getAccessUrl(record) {
  if (!record) return '#';
  if (record.shortCode) {
    return `${API_BASE}/r/${record.shortCode}`;
  }
  return `${API_BASE}/api/qr/${record._id}/access`;
}
