const HttpError = require('../utils/httpError');

function notFound(req, res, next) {
  res.status(404).json({ success: false, data: null, error: 'Route not found' });
}

function errorHandler(err, req, res, next) {
  const isKnown = err instanceof HttpError;
  const status = isKnown ? err.status : err.status || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isKnown || status >= 500) {
    console.error('[error]', err);
  }

  let message;
  if (isKnown) {
    message = err.message;
  } else if (status >= 500) {
    message = isProduction ? 'Internal server error' : err.message || 'Internal server error';
  } else {
    message = '请求失败';
  }

  res.status(status).json({ success: false, data: null, error: message });
}

module.exports = { notFound, errorHandler };
