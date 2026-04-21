const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const multer = require('multer');

const HttpError = require('../utils/httpError');

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

const EXT_BY_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const UPLOADS_ROOT = path.resolve(__dirname, '..', '..', 'uploads');
const IMAGES_ROOT = path.join(UPLOADS_ROOT, 'images');

function currentYearMonthDir() {
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return path.join(IMAGES_ROOT, year, month);
}

const storage = multer.diskStorage({
  destination(req, _file, cb) {
    const dir = currentYearMonthDir();
    fs.mkdir(dir, { recursive: true }, (err) => {
      if (err) return cb(err);
      req._uploadDir = dir;
      cb(null, dir);
    });
  },
  filename(_req, file, cb) {
    const ext = EXT_BY_MIME[file.mimetype];
    if (!ext) return cb(new HttpError(400, '不支持的图片类型'));
    const name = crypto.randomBytes(16).toString('hex');
    cb(null, `${name}.${ext}`);
  },
});

const imageUpload = multer({
  storage,
  limits: { fileSize: MAX_SIZE },
  fileFilter(_req, file, cb) {
    if (!EXT_BY_MIME[file.mimetype]) {
      return cb(new HttpError(400, '只支持 JPG / PNG / WebP / GIF 格式'));
    }
    cb(null, true);
  },
});

function buildPublicUrl(absolutePath) {
  const rel = path.relative(UPLOADS_ROOT, absolutePath).split(path.sep).join('/');
  return `/uploads/${rel}`;
}

function handleMulterError(err, _req, _res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(new HttpError(400, '图片超出大小限制（最大 5MB）'));
    }
    return next(new HttpError(400, `上传失败：${err.message}`));
  }
  next(err);
}

module.exports = {
  imageUpload,
  buildPublicUrl,
  handleMulterError,
  UPLOADS_ROOT,
  MAX_SIZE,
};
