const {
  createRecord,
  listRecords,
  getRecordById,
  getRecordByShortCode,
  recordScan,
  removeRecord,
} = require('../models/QrCode');
const {
  uploadImageBuffer,
  deleteCloudinaryAsset,
} = require('../config/cloudinary');
const {
  createAppError,
  normalizeAndValidateUrl,
  generateShortCode,
  buildQrOptions,
  generateQrDataUrl,
  generateQrBuffer,
  generateQrSvg,
} = require('../utils/qrGenerator');

function extractQrOptionsFromBody(body = {}) {
  return buildQrOptions({
    foregroundColor: body.foregroundColor,
    backgroundColor: body.backgroundColor,
    width: body.width,
    margin: body.margin,
    errorCorrectionLevel: body.errorCorrectionLevel,
  });
}

function sanitizeFilename(name) {
  return String(name || 'qr-code')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'qr-code';
}

/**
 * POST /api/qr/link
 * Create a Link-to-QR record.
 */
async function createLinkQr(req, res, next) {
  try {
    const { url, title } = req.body;
    const normalizedUrl = normalizeAndValidateUrl(url);
    const qrOptions = extractQrOptionsFromBody(req.body);
    const shortCode = generateShortCode();

    const qrDataUrl = await generateQrDataUrl(normalizedUrl, qrOptions);

    const parsedHost = new URL(normalizedUrl).hostname.replace(/^www\./, '');
    const resolvedTitle =
      typeof title === 'string' && title.trim()
        ? title.trim().slice(0, 120)
        : parsedHost;

    const record = await createRecord({
      ownerId: req.userId,
      title: resolvedTitle,
      type: 'link',
      shortCode,
      originalValue: url.trim(),
      targetUrl: normalizedUrl,
      qrDataUrl,
      cloudinaryPublicId: null,
      photoMeta: null,
      qrOptions,
    });

    return res.status(201).json({
      success: true,
      message: 'Link QR code generated successfully.',
      data: record,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/qr/photo
 * Upload photo to Cloudinary and generate a Photo-to-QR record.
 */
async function createPhotoQr(req, res, next) {
  try {
    if (!req.file || !req.file.buffer) {
      throw createAppError('Please select a photo to upload.', 400, 'PHOTO_REQUIRED');
    }

    const qrOptions = extractQrOptionsFromBody(req.body);
    const uploadResult = await uploadImageBuffer(req.file.buffer, {
      originalName: req.file.originalname,
    });

    const shortCode = generateShortCode();
    const qrDataUrl = await generateQrDataUrl(uploadResult.secureUrl, qrOptions);

    const rawTitle = req.body.title;
    const fallbackName = req.file.originalname.replace(/\.[^/.]+$/, '');
    const resolvedTitle =
      typeof rawTitle === 'string' && rawTitle.trim()
        ? rawTitle.trim().slice(0, 120)
        : fallbackName || 'Uploaded Photo';

    const record = await createRecord({
      ownerId: req.userId,
      title: resolvedTitle,
      type: 'photo',
      shortCode,
      originalValue: req.file.originalname,
      targetUrl: uploadResult.secureUrl,
      qrDataUrl,
      cloudinaryPublicId: uploadResult.publicId,
      photoMeta: {
        width: uploadResult.width,
        height: uploadResult.height,
        format: uploadResult.format,
        bytes: uploadResult.bytes,
        originalName: req.file.originalname,
      },
      qrOptions,
    });

    return res.status(201).json({
      success: true,
      message: 'Photo uploaded to Cloudinary and QR code generated.',
      data: record,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/qr
 * Fetch generated QR history with optional ?type and ?search filters.
 */
async function getAllQrs(req, res, next) {
  try {
    const { type, search } = req.query;
    const records = await listRecords({ ownerId: req.userId, type, search });
    return res.json({
      success: true,
      count: records.length,
      data: records,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/qr/:id
 * Fetch a single QR code record by ID.
 */
async function getQrById(req, res, next) {
  try {
    const record = await getRecordById(req.params.id);
    if (!record) {
      throw createAppError('QR code record not found.', 404, 'QR_NOT_FOUND');
    }
    return res.json({
      success: true,
      data: record,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/qr/:id/download?format=png|svg&size=512
 * Download the QR image as PNG or SVG attachment.
 */
async function downloadQr(req, res, next) {
  try {
    const record = await getRecordById(req.params.id);
    if (!record) {
      throw createAppError('QR code record not found.', 404, 'QR_NOT_FOUND');
    }

    const format = String(req.query.format || 'png').toLowerCase() === 'svg' ? 'svg' : 'png';
    const downloadOpts = buildQrOptions({
      ...(record.qrOptions || {}),
      width: req.query.size || (record.qrOptions && record.qrOptions.width) || 512,
    });

    const filenameBase = sanitizeFilename(record.title || record.shortCode);

    if (format === 'svg') {
      const svgString = await generateQrSvg(record.targetUrl, downloadOpts);
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${filenameBase}-${record.shortCode}.svg"`
      );
      return res.send(svgString);
    }

    const pngBuffer = await generateQrBuffer(record.targetUrl, downloadOpts);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filenameBase}-${record.shortCode}.png"`
    );
    return res.send(pngBuffer);
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/qr/:id/access or GET /r/:shortCode
 * Tracks scan/access count and redirects to the underlying link or Cloudinary photo.
 */
async function accessQr(req, res, next) {
  try {
    const lookup = req.params.shortCode
      ? await getRecordByShortCode(req.params.shortCode)
      : await getRecordById(req.params.id);

    if (!lookup) {
      throw createAppError('QR destination not found.', 404, 'QR_NOT_FOUND');
    }

    const updated = (await recordScan(lookup._id)) || lookup;

    if (req.query.mode === 'json') {
      return res.json({
        success: true,
        targetUrl: updated.targetUrl,
        data: updated,
      });
    }

    return res.redirect(302, updated.targetUrl);
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/qr/:id
 * Delete QR record and clean up its Cloudinary photo asset if applicable.
 */
async function deleteQr(req, res, next) {
  try {
    const existing = await getRecordById(req.params.id);
    if (!existing) {
      throw createAppError('QR code record not found.', 404, 'QR_NOT_FOUND');
    }

    if (existing.ownerId && existing.ownerId !== req.userId) {
      throw createAppError('You do not have permission to delete this QR code.', 403, 'FORBIDDEN');
    }

    if (existing.cloudinaryPublicId) {
      await deleteCloudinaryAsset(existing.cloudinaryPublicId);
    }

    await removeRecord(req.params.id);

    return res.json({
      success: true,
      message: 'QR code deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createLinkQr,
  createPhotoQr,
  getAllQrs,
  getQrById,
  downloadQr,
  accessQr,
  deleteQr,
};
