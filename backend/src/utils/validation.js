const USERNAME_RE = /^[A-Za-z0-9_\u4e00-\u9fa5]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  if (value.length < 6) return '密码长度至少 6 位';
  if (value.length > 64) return '密码长度不能超过 64';
  return null;
}

module.exports = { validateUsername, validateEmail, validatePassword };
