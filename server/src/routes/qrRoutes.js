const express = require('express');
const {
  createLinkQr,
  createPhotoQr,
  getAllQrs,
  getQrById,
  downloadQr,
  accessQr,
  deleteQr,
} = require('../controllers/qrController');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.get('/', getAllQrs);
router.post('/link', createLinkQr);
router.post('/photo', upload.single('photo'), createPhotoQr);
router.get('/:id', getQrById);
router.get('/:id/download', downloadQr);
router.get('/:id/access', accessQr);
router.delete('/:id', deleteQr);

module.exports = router;
