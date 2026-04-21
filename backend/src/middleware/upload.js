const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const multer = require('multer');
const sharp = require('sharp');

const HttpError = require('../utils/httpError');

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_CLIENT_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_SNIFFED_EXT = {
  jpg: 'jpg',
  png: 'png',
  webp: 'webp',
  gif: 'gif',
};

const UPLOADS_ROOT = path.resolve(__dirname, '..', '..', 'uploads');
const IMAGES_ROOT = path.join(UPLOADS_ROOT, 'images');

function currentYearMonthDir() {
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return path.join(IMAGES_ROOT, year, month);
}

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_CLIENT_MIME.has(file.mimetype)) {
      return cb(new HttpError(400, '只支持 JPG / PNG / WebP / GIF 格式'));
    }
    cb(null, true);
  },
});

async function persistImageBuffer(buffer) {
  const { fileTypeFromBuffer } = await import('file-type');
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !ALLOWED_SNIFFED_EXT[detected.ext]) {
    throw new HttpError(400, '图片格式校验失败：文件内容与声明类型不符');
  }

  const ext = ALLOWED_SNIFFED_EXT[detected.ext];
  const dir = currentYearMonthDir();
  await fs.promises.mkdir(dir, { recursive: true });
  const name = crypto.randomBytes(16).toString('hex');
  const absolutePath = path.join(dir, `${name}.${ext}`);

  if (ext === 'gif') {
    await fs.promises.writeFile(absolutePath, buffer);
  } else {
    let pipeline = sharp(buffer, { failOn: 'error' }).rotate();
    if (ext === 'jpg') pipeline = pipeline.jpeg({ quality: 85, mozjpeg: true });
    else if (ext === 'png') pipeline = pipeline.png({ compressionLevel: 9 });
    else if (ext === 'webp') pipeline = pipeline.webp({ quality: 85 });
    await pipeline.toFile(absolutePath);
  }

  return { absolutePath, ext };
}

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
  persistImageBuffer,
  buildPublicUrl,
  handleMulterError,
  UPLOADS_ROOT,
  MAX_SIZE,
};
