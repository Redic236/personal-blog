const jwt = require('jsonwebtoken');

const { jwt: jwtCfg } = require('../config/env');
const HttpError = require('../utils/httpError');

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) return next(new HttpError(401, '未登录'));

  try {
    const payload = jwt.verify(token, jwtCfg.secret, {
      algorithms: [jwtCfg.algorithm],
    });
    req.user = { id: payload.id, username: payload.username };
    next();
  } catch (err) {
    next(new HttpError(401, '登录已失效，请重新登录'));
  }
}

module.exports = { requireAuth };
