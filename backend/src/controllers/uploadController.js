const { buildPublicUrl } = require('../middleware/upload');
const HttpError = require('../utils/httpError');

function uploadImage(req, res, next) {
  try {
    if (!req.file) {
      throw new HttpError(400, '未收到文件，请确认字段名为 "image"');
    }
    const url = buildPublicUrl(req.file.path);
    res.status(201).json({
      success: true,
      data: {
        url,
        size: req.file.size,
        mimeType: req.file.mimetype,
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { uploadImage };
