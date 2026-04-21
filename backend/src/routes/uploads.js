const express = require('express');

const { requireAuth } = require('../middleware/auth');
const { imageUpload, handleMulterError } = require('../middleware/upload');
const uploadController = require('../controllers/uploadController');

const router = express.Router();

router.post(
  '/image',
  requireAuth,
  imageUpload.single('image'),
  handleMulterError,
  uploadController.uploadImage
);

module.exports = router;
