import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { createComment, deleteComment, listComments } from '../api/comments';
import { extractApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Avatar } from './Avatar';
import type { Comment } from '../types/api';

const PAGE_SIZE = 20;
const MAX_CONTENT = 1000;

interface CommentSectionProps {
  postId: number;
  postAuthorId: number;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function CommentSection({ postId, postAuthorId }: CommentSectionProps) {
  const { isAuthenticated, user } = useAuth();

  const [items, setItems] = useState<Comment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setListError(null);
    setItems([]);
    setTotal(0);
    setPage(1);

    listComments({ postId, page: 1, pageSize: PAGE_SIZE })
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setTotal(result.total);
      })
      .catch((err: unknown) => {
        if (!cancelled) setListError(extractApiError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [postId]);

  async function handleLoadMore(): Promise<void> {
    if (loading) return;
    const next = page + 1;
    setLoading(true);
    setListError(null);
    try {
      const result = await listComments({ postId, page: next, pageSize: PAGE_SIZE });
      setItems((prev) => [...prev, ...result.items]);
      setTotal(result.total);
      setPage(next);
    } catch (err) {
      setListError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (submitting) return;

    const trimmed = content.trim();
    if (!trimmed) {
      setSubmitError('评论内容不能为空');
      return;
    }
    if (trimmed.length > MAX_CONTENT) {
      setSubmitError(`评论长度不能超过 ${MAX_CONTENT}`);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const comment = await createComment(postId, trimmed);
      setItems((prev) => [comment, ...prev]);
      setTotal((prev) => prev + 1);
      setContent('');
    } catch (err) {
      setSubmitError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(comment: Comment): Promise<void> {
    if (deletingId !== null) return;
    const confirmed = window.confirm('确认删除这条评论？');
    if (!confirmed) return;

    setDeletingId(comment.id);
    try {
      await deleteComment(comment.id);
      setItems((prev) => prev.filter((c) => c.id !== comment.id));
      setTotal((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setListError(extractApiError(err));
    } finally {
      setDeletingId(null);
    }
  }

  const hasMore = items.length < total;
  const isPostOwner = user?.id === postAuthorId;

  return (
    <section className="comment-section">
      <h2 className="comment-section-title">评论 ({total})</h2>

      {isAuthenticated ? (
        <form className="comment-form" onSubmit={handleSubmit} noValidate>
          <textarea
            className="comment-input"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={MAX_CONTENT}
            placeholder="写下你的评论…"
            rows={3}
            disabled={submitting}
          />
          <div className="comment-form-footer">
            <span className="comment-char-count">
              {content.length} / {MAX_CONTENT}
            </span>
            <button type="submit" className="primary" disabled={submitting}>
              {submitting ? '发送中…' : '发送评论'}
            </button>
          </div>
          {submitError && <p className="form-error" role="alert">{submitError}</p>}
        </form>
      ) : (
        <p className="comment-signin-hint">
          <Link to="/login">登录</Link> 后参与评论
        </p>
      )}

      {listError && <p className="form-error" role="alert">{listError}</p>}

      {items.length === 0 && !loading && !listError && (
        <p className="home-empty">还没有评论，来抢个沙发</p>
      )}

      <ul className="comment-list">
        {items.map((comment) => {
          const canDelete =
            (user?.id === comment.author.id || isPostOwner) && isAuthenticated;
          return (
            <li key={comment.id} className="comment-item">
              <div className="comment-header">
                <Avatar username={comment.author.username} avatar={comment.author.avatar} size={28} />
                <span className="comment-author">{comment.author.username}</span>
                <span className="comment-time">{formatDateTime(comment.created_at)}</span>
                {canDelete && (
                  <button
                    type="button"
                    className="comment-delete"
                    onClick={() => handleDelete(comment)}
                    disabled={deletingId === comment.id}
                  >
                    {deletingId === comment.id ? '删除中…' : '删除'}
                  </button>
                )}
              </div>
              <div className="comment-body">{comment.content}</div>
            </li>
          );
        })}
      </ul>

      {hasMore && (
        <div className="comment-load-more">
          <button type="button" onClick={handleLoadMore} disabled={loading}>
            {loading ? '加载中…' : '加载更多'}
          </button>
        </div>
      )}
    </section>
  );
}
