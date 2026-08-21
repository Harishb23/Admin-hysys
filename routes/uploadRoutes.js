const express = require('express');
const router = express.Router();
const path = require('path');
const { sendSuccess, sendError } = require('../middleware/errorHandler');
const { authenticateToken } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

/**
 * POST /api/upload/image
 * Upload image and return public accessible URL
 */
router.post('/image', authenticateToken, uploadImage.single('image'), (req, res, next) => {
  try {
    if (!req.file) {
      return sendError(res, 'No image file uploaded.', 400);
    }

    const relativePath = `/uploads/images/${req.file.filename}`;
    const hostUrl = `${req.protocol}://${req.get('host')}`;
    const fullUrl = `${hostUrl}${relativePath}`;

    return sendSuccess(
      res,
      {
        url: fullUrl,
        relativePath,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size
      },
      'Image uploaded successfully.',
      201
    );
  } catch (err) {
    next(err);
  }
});

module.exports = router;
