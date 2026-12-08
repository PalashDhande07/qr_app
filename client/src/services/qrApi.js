import { ensureUserCookie } from '../utils/qrCookies';

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:5000').replace(/\/$/, '');

async function parseJsonResponse(response) {
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      (payload && payload.message) || `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.code = payload && payload.code;
    throw err;
  }

  return payload;
}

export async function fetchHealth() {
  ensureUserCookie();
  const res = await fetch(`${API_BASE}/api/health`, {
    credentials: 'include',
  });
  return parseJsonResponse(res);
}

export async function fetchQrList({ type = 'all', search = '' } = {}) {
  ensureUserCookie();
  const params = new URLSearchParams();
  if (type && type !== 'all') params.set('type', type);
  if (search.trim()) params.set('search', search.trim());

  const query = params.toString();
  const res = await fetch(`${API_BASE}/api/qr${query ? `?${query}` : ''}`, {
    credentials: 'include',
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
  ensureUserCookie();
  const res = await fetch(`${API_BASE}/api/qr/link`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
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
  ensureUserCookie();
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
    body: formData,
  });
  return parseJsonResponse(res);
}

export async function deleteQr(id) {
  ensureUserCookie();
  const res = await fetch(`${API_BASE}/api/qr/${id}`, {
    method: 'DELETE',
    credentials: 'include',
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
