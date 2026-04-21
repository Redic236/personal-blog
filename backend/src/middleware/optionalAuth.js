const jwt = require('jsonwebtoken');

const { jwt: jwtCfg } = require('../config/env');

function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return next();

  const token = header.slice(7).trim();
  if (!token) return next();

  try {
    const payload = jwt.verify(token, jwtCfg.secret, {
      algorithms: [jwtCfg.algorithm],
    });
    req.user = { id: payload.id, username: payload.username };
  } catch {
    // invalid/expired token on a public endpoint → treat as anonymous, do not 401
  }
  next();
}

module.exports = { optionalAuth };
