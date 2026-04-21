const USERNAME_RE = /^[A-Za-z0-9_\u4e00-\u9fa5]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AVATAR_HTTPS_RE = /^https:\/\/[^\s<>"']+$/;

function validateUsername(value) {
  if (typeof value !== 'string') return '用户名格式不正确';
  if (!USERNAME_RE.test(value)) return '用户名需为 3-20 位字母、数字、下划线或中文';
  return null;
}

function validateEmail(value) {
  if (typeof value !== 'string') return '邮箱格式不正确';
  if (value.length > 100) return '邮箱长度不能超过 100';
  if (!EMAIL_RE.test(value)) return '邮箱格式不正确';
  return null;
}

function validatePassword(value) {
  if (typeof value !== 'string') return '密码格式不正确';
  if (value.length < 8) return '密码长度至少 8 位';
  if (value.length > 64) return '密码长度不能超过 64';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return '密码需包含至少一个字母和一个数字';
  }
  return null;
}

function validateAvatarUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '头像 URL 格式不正确';
  const trimmed = value.trim();
  if (trimmed.startsWith('/uploads/')) return null;
  if (AVATAR_HTTPS_RE.test(trimmed)) return null;
  return '头像 URL 只能是站内 /uploads/ 路径或 https:// 链接';
}

module.exports = {
  validateUsername,
  validateEmail,
  validatePassword,
  validateAvatarUrl,
};
