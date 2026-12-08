const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'qr-studio-data')
  : path.join(__dirname, '..', '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'qr-records.json');

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

function readRecords() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRecords(records) {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), 'utf8');
}

function create(payload) {
  const records = readRecords();
  const now = new Date().toISOString();
  const record = {
    _id: crypto.randomBytes(12).toString('hex'),
    scanCount: 0,
    createdAt: now,
    updatedAt: now,
    ...payload,
  };
  records.unshift(record);
  writeRecords(records);
  return record;
}

function findAll({ ownerId, type, search } = {}) {
  let records = readRecords();

  if (ownerId) {
    records = records.filter((item) => item.ownerId === ownerId);
  }

  if (type && (type === 'link' || type === 'photo')) {
    records = records.filter((item) => item.type === type);
  }

  if (search && search.trim()) {
    const needle = search.trim().toLowerCase();
    records = records.filter(
      (item) =>
        (item.title || '').toLowerCase().includes(needle) ||
        (item.targetUrl || '').toLowerCase().includes(needle) ||
        (item.originalValue || '').toLowerCase().includes(needle)
    );
  }

  return records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function findById(id) {
  const records = readRecords();
  return records.find((item) => item._id === id) || null;
}

function findByShortCode(shortCode) {
  const records = readRecords();
  return records.find((item) => item.shortCode === shortCode) || null;
}

function incrementScans(id) {
  const records = readRecords();
  const idx = records.findIndex((item) => item._id === id);
  if (idx === -1) return null;

  records[idx].scanCount = (records[idx].scanCount || 0) + 1;
  records[idx].updatedAt = new Date().toISOString();
  writeRecords(records);
  return records[idx];
}

function deleteById(id) {
  const records = readRecords();
  const idx = records.findIndex((item) => item._id === id);
  if (idx === -1) return null;

  const [removed] = records.splice(idx, 1);
  writeRecords(records);
  return removed;
}

module.exports = {
  create,
  findAll,
  findById,
  findByShortCode,
  incrementScans,
  deleteById,
};
