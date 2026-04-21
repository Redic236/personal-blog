'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import Link from 'next/link';
import { deletePost, listMinePosts } from '@/api/posts';
import type { MineStatusFilter } from '@/api/posts';
import { updateMe } from '@/api/users';
import { uploadImage } from '@/api/uploads';
import { extractApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { ProtectedRoute } from '@/auth/ProtectedRoute';
import { Avatar } from '@/components/Avatar';
import { SkeletonPostList } from '@/components/Skeleton';
import { useToast } from '@/components/Toast';
import { useConfirm } from '@/components/ConfirmDialog';
import type { Post } from '@/types/api';

const TABS: { value: MineStatusFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'published', label: '已发布' },
  { value: 'draft', label: '草稿' },
];

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function ProfileView() {
  const { user, token, login } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState<MineStatusFilter>('all');
  const [items, setItems] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const avatarFileRef = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  async function persistAvatar(nextUrl: string | null): Promise<void> {
    if (!token) return;
    const updated = await updateMe({ avatar: nextUrl });
    login(token, updated);
  }

  async function handleAvatarFileChange(e: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setUploadingAvatar(true);
    setAvatarError(null);
    try {
      const result = await uploadImage(file);
      await persistAvatar(result.url);
      toast.show('头像已更新', { type: 'success' });
    } catch (err) {
      setAvatarError(extractApiError(err));
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleAvatarClear(): Promise<void> {
    if (uploadingAvatar) return;
    setUploadingAvatar(true);
    setAvatarError(null);
    try {
      await persistAvatar(null);
      toast.show('头像已移除', { type: 'success' });
    } catch (err) {
      setAvatarError(extractApiError(err));
    } finally {
      setUploadingAvatar(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    listMinePosts({ page: 1, pageSize: 50, status: tab })
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setTotal(result.total);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(extractApiError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tab]);

  async function handleDelete(post: Post): Promise<void> {
    if (deletingId !== null) return;
    const kind = post.status === 'draft' ? '草稿' : '文章';
    const confirmed = await confirm({
      title: `删除${kind}`,
      message: `确认删除${kind}「${post.title}」？此操作不可恢复。`,
      confirmLabel: '删除',
      danger: true,
    });
    if (!confirmed) return;

    setDeletingId(post.id);
    setError(null);
    try {
      await deletePost(post.id);
      setItems((prev) => prev.filter((p) => p.id !== post.id));
      setTotal((prev) => Math.max(0, prev - 1));
      toast.show(`已删除${kind}`, { type: 'success' });
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="profile-page">
      <h1>个人中心</h1>

      {user && (
        <div className="profile-info-card">
          <Avatar username={user.username} avatar={user.avatar} size={72} />
          <div className="profile-info-fields">
            <div className="profile-info-name">{user.username}</div>
            <div className="profile-info-meta">{user.email}</div>
            <div className="profile-info-meta">注册于 {formatDate(user.created_at)}</div>
            <div className="profile-avatar-actions">
              <input
                ref={avatarFileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleAvatarFileChange}
                hidden
              />
              <button
                type="button"
                onClick={() => avatarFileRef.current?.click()}
                disabled={uploadingAvatar}
              >
                {uploadingAvatar ? '处理中…' : '上传头像'}
              </button>
              {user.avatar && (
                <button
                  type="button"
                  onClick={handleAvatarClear}
                  disabled={uploadingAvatar}
                >
                  移除
                </button>
              )}
            </div>
            {avatarError && (
              <p className="form-error" role="alert">{avatarError}</p>
            )}
          </div>
        </div>
      )}

      <h2 className="profile-section-title">我的文章</h2>

      <div className="category-tabs" role="tablist">
        {TABS.map((t) => {
          const active = t.value === tab;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              className={active ? 'category-tab active' : 'category-tab'}
              onClick={() => setTab(t.value)}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {loading && items.length === 0 && <SkeletonPostList count={3} />}
      {!loading && !error && items.length === 0 && (
        <p className="home-empty">还没有文章</p>
      )}

      <ul className="profile-post-list">
        {items.map((post) => {
          const target = post.status === 'draft' ? `/write?id=${post.id}` : `/post/${post.id}`;
          const isDeleting = deletingId === post.id;
          return (
            <li key={post.id} className="profile-post-item">
              <Link href={target} className="profile-post-link">
                <span className={`post-status-badge ${post.status}`}>
                  {post.status === 'draft' ? '草稿' : '已发布'}
                </span>
                <span className="profile-post-title">{post.title}</span>
                {post.category && (
                  <span className="profile-post-category">{post.category}</span>
                )}
                <span className="profile-post-date">{formatDate(post.updated_at)}</span>
              </Link>
              <button
                type="button"
                className="profile-post-delete"
                onClick={() => handleDelete(post)}
                disabled={isDeleting}
                title="删除"
                aria-label={`删除：${post.title}`}
              >
                <svg
                  className="profile-post-delete-icon"
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  <line x1="10" y1="11" x2="10" y2="17" />
                  <line x1="14" y1="11" x2="14" y2="17" />
                </svg>
              </button>
            </li>
          );
        })}
      </ul>

      {total > 50 && (
        <p className="home-empty">超过 50 篇，目前只显示最近更新的 50 条</p>
      )}
    </section>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfileView />
    </ProtectedRoute>
  );
}
