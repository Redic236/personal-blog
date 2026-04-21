'use client';

import { Suspense, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { loginRequest } from '@/api/auth';
import { extractApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get('from') ?? '/';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (submitting) return;

    if (!username.trim()) return setError('请输入用户名');
    if (!password) return setError('请输入密码');

    setSubmitting(true);
    setError(null);
    try {
      const result = await loginRequest({ username: username.trim(), password });
      login(result.token, result.user);
      router.replace(from);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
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
        <span>密码</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          disabled={submitting}
          required
        />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? '登录中…' : '登录'}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <section className="auth-page">
      <h1>登录</h1>
      <Suspense fallback={<p className="home-empty">加载中…</p>}>
        <LoginForm />
      </Suspense>
      <p className="auth-footer">
        还没有账号？<Link href="/register">去注册</Link>
      </p>
    </section>
  );
}
