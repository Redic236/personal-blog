const {
  buildPublicUrl,
  persistImageBuffer,
} = require('../middleware/upload');
const HttpError = require('../utils/httpError');

async function uploadImage(req, res, next) {
  try {
    if (!req.file || !req.file.buffer) {
      throw new HttpError(400, '未收到文件，请确认字段名为 "image"');
    }

    const { absolutePath } = await persistImageBuffer(req.file.buffer);
    const url = buildPublicUrl(absolutePath);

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
