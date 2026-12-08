const mongoose = require('mongoose');
const { isDbConnected } = require('../config/db');
const localStore = require('../utils/localStore');

const qrCodeSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Untitled QR',
    },
    type: {
      type: String,
      enum: ['link', 'photo'],
      required: true,
    },
    shortCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    originalValue: {
      type: String,
      required: true,
      trim: true,
    },
    targetUrl: {
      type: String,
      required: true,
      trim: true,
    },
    qrDataUrl: {
      type: String,
      required: true,
    },
    cloudinaryPublicId: {
      type: String,
      default: null,
    },
    photoMeta: {
      width: { type: Number, default: null },
      height: { type: Number, default: null },
      format: { type: String, default: null },
      bytes: { type: Number, default: null },
      originalName: { type: String, default: null },
    },
    qrOptions: {
      foregroundColor: { type: String, default: '#0F172A' },
      backgroundColor: { type: String, default: '#FFFFFF' },
      width: { type: Number, default: 400 },
      margin: { type: Number, default: 2 },
      errorCorrectionLevel: { type: String, default: 'M' },
    },
    scanCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const QrCode = mongoose.model('QrCode', qrCodeSchema);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function createRecord(payload) {
  if (isDbConnected()) {
    const doc = await QrCode.create(payload);
    return doc.toObject();
  }
  return localStore.create(payload);
}

async function listRecords({ ownerId, type, search } = {}) {
  if (isDbConnected()) {
    const filter = {};
    if (ownerId) {
      filter.ownerId = ownerId;
    }
    if (type && (type === 'link' || type === 'photo')) {
      filter.type = type;
    }
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { title: regex },
        { targetUrl: regex },
        { originalValue: regex },
      ];
    }
    return QrCode.find(filter).sort({ createdAt: -1 }).lean();
  }
  return localStore.findAll({ ownerId, type, search });
}

async function getRecordById(id) {
  if (isDbConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }
    return QrCode.findById(id).lean();
  }
  return localStore.findById(id);
}

async function getRecordByShortCode(shortCode) {
  if (isDbConnected()) {
    return QrCode.findOne({ shortCode }).lean();
  }
  return localStore.findByShortCode(shortCode);
}

async function recordScan(id) {
  if (isDbConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }
    return QrCode.findByIdAndUpdate(
      id,
      { $inc: { scanCount: 1 } },
      { new: true }
    ).lean();
  }
  return localStore.incrementScans(id);
}

async function removeRecord(id) {
  if (isDbConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }
    return QrCode.findByIdAndDelete(id).lean();
  }
  return localStore.deleteById(id);
}

module.exports = {
  QrCode,
  createRecord,
  listRecords,
  getRecordById,
  getRecordByShortCode,
  recordScan,
  removeRecord,
};
