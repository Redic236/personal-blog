function notFound(req, res, next) {
  res.status(404).json({ success: false, data: null, error: 'Route not found' });
}

function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const message = status === 500 && process.env.NODE_ENV === 'production'
    ? 'Internal server error'
    : err.message || 'Internal server error';

  if (status === 500) {
    console.error('[error]', err);
  }

  res.status(status).json({ success: false, data: null, error: message });
}

module.exports = { notFound, errorHandler };
