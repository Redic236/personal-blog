'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { loginRequest, registerRequest } from '@/api/auth';
import { extractApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';

const USERNAME_RE = /^[A-Za-z0-9_\u4e00-\u9fa5]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clientValidate(
  username: string,
  email: string,
  password: string
): string | null {
  if (!USERNAME_RE.test(username)) return '用户名需为 3-20 位字母、数字、下划线或中文';
  if (!EMAIL_RE.test(email)) return '邮箱格式不正确';
  if (password.length < 6) return '密码长度至少 6 位';
  return null;
}

export default function RegisterPage() {
  const { login } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = username.trim();
    const trimmedEmail = email.trim();
    const localError = clientValidate(trimmedName, trimmedEmail, password);
    if (localError) return setError(localError);

    setSubmitting(true);
    setError(null);
    try {
      await registerRequest({
        username: trimmedName,
        email: trimmedEmail,
        password,
      });
      const loginResult = await loginRequest({
        username: trimmedName,
        password,
      });
      login(loginResult.token, loginResult.user);
      router.replace('/');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-page">
      <h1>注册</h1>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label>
          <span>用户名</span>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            disabled={submitting}
            required
          />
        </label>
        <label>
          <span>邮箱</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            disabled={submitting}
            required
          />
        </label>
        <label>
          <span>密码</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            disabled={submitting}
            required
          />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? '注册中…' : '注册'}
        </button>
      </form>
      <p className="auth-footer">
        已有账号？<Link href="/login">去登录</Link>
      </p>
    </section>
  );
}
