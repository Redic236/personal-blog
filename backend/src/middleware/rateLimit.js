const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const { isProduction } = require('../config/env');

function jsonMessage(message) {
  return { success: false, data: null, error: message };
}

function makeLimiter({ windowMs, max, message, keyGenerator }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: jsonMessage(message),
    skip: () => !isProduction,
    keyGenerator,
  });
}

const loginLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: '登录尝试过于频繁，请 15 分钟后再试',
});

const registerLimiter = makeLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: '注册次数过多，请稍后再试',
});

const commentLimiter = makeLimiter({
  windowMs: 60 * 1000,
  max: 10,
  message: '评论过于频繁，请稍后再试',
  keyGenerator: (req) =>
    req.user ? `user:${req.user.id}` : ipKeyGenerator(req.ip),
});

const uploadLimiter = makeLimiter({
  windowMs: 60 * 60 * 1000,
  max: 30,
  message: '上传次数已达上限，请稍后再试',
  keyGenerator: (req) =>
    req.user ? `user:${req.user.id}` : ipKeyGenerator(req.ip),
});

const viewLimiter = makeLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: '请求过于频繁',
});

const generalLimiter = makeLimiter({
  windowMs: 60 * 1000,
  max: 300,
  message: '请求过于频繁',
});

module.exports = {
  loginLimiter,
  registerLimiter,
  commentLimiter,
  uploadLimiter,
  viewLimiter,
  generalLimiter,
};
