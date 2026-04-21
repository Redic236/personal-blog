const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const { bcrypt: bcryptCfg, jwt: jwtCfg } = require('../config/env');
const userModel = require('../models/userModel');
const HttpError = require('../utils/httpError');
const {
  validateUsername,
  validateEmail,
  validatePassword,
} = require('../utils/validation');

function toPublicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    created_at: user.created_at,
  };
}

async function register(req, res, next) {
  try {
    const { username, email, password } = req.body || {};

    const usernameErr = validateUsername(username);
    if (usernameErr) throw new HttpError(400, usernameErr);
    const emailErr = validateEmail(email);
    if (emailErr) throw new HttpError(400, emailErr);
    const passwordErr = validatePassword(password);
    if (passwordErr) throw new HttpError(400, passwordErr);

    const [existingByName, existingByEmail] = await Promise.all([
      userModel.findByUsername(username),
      userModel.findByEmail(email),
    ]);
    if (existingByName) throw new HttpError(409, '用户名已被占用');
    if (existingByEmail) throw new HttpError(409, '邮箱已被注册');

    const passwordHash = await bcrypt.hash(password, bcryptCfg.saltRounds);
    const user = await userModel.create({ username, email, passwordHash });

    res.status(201).json({
      success: true,
      data: { user: toPublicUser(user) },
      error: null,
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { username, password } = req.body || {};

    if (typeof username !== 'string' || !username.trim()) {
      throw new HttpError(400, '用户名不能为空');
    }
    if (typeof password !== 'string' || !password) {
      throw new HttpError(400, '密码不能为空');
    }

    const user = await userModel.findByUsername(username);
    if (!user) throw new HttpError(401, '用户名或密码错误');

    const matched = await bcrypt.compare(password, user.password);
    if (!matched) throw new HttpError(401, '用户名或密码错误');

    const token = jwt.sign(
      { id: user.id, username: user.username },
      jwtCfg.secret,
      { expiresIn: jwtCfg.expiresIn, algorithm: jwtCfg.algorithm }
    );

    res.json({
      success: true,
      data: { token, user: toPublicUser(user) },
      error: null,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login };
