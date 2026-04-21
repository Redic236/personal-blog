const userModel = require('../models/userModel');
const HttpError = require('../utils/httpError');
const { validateAvatarUrl } = require('../utils/validation');

const MAX_AVATAR = 255;

async function getMe(req, res, next) {
  try {
    const user = await userModel.findPublicById(req.user.id);
    if (!user) throw new HttpError(404, '用户不存在');
    res.json({ success: true, data: { user }, error: null });
  } catch (err) {
    next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const body = req.body || {};
    const fields = {};

    if ('avatar' in body) {
      const avatar = body.avatar;
      if (avatar === null) {
        fields.avatar = null;
      } else {
        if (typeof avatar !== 'string' || avatar.length > MAX_AVATAR) {
          throw new HttpError(400, `头像 URL 长度不能超过 ${MAX_AVATAR}`);
        }
        const err = validateAvatarUrl(avatar);
        if (err) throw new HttpError(400, err);
        fields.avatar = avatar.trim();
      }
    }

    const user = await userModel.update(req.user.id, fields);
    if (!user) throw new HttpError(404, '用户不存在');
    res.json({ success: true, data: { user }, error: null });
  } catch (err) {
    next(err);
  }
}

module.exports = { getMe, updateMe };
