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
const LONG_CONTENT_CHARS = 300;
const LONG_CONTENT_LINES = 3;

function isLongContent(content: string): boolean {
  if (content.length > LONG_CONTENT_CHARS) return true;
  return content.split('\n').length > LONG_CONTENT_LINES;
}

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

  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const [collapsedThreads, setCollapsedThreads] = useState<Set<number>>(new Set());
  const [expandedBodies, setExpandedBodies] = useState<Set<number>>(new Set());

  function toggleThread(topId: number): void {
    setCollapsedThreads((prev) => {
      const next = new Set(prev);
      if (next.has(topId)) next.delete(topId);
      else next.add(topId);
      return next;
    });
  }

  function toggleBody(commentId: number): void {
    setExpandedBodies((prev) => {
      const next = new Set(prev);
      if (next.has(commentId)) next.delete(commentId);
      else next.add(commentId);
      return next;
    });
  }

  function expandThread(topId: number): void {
    setCollapsedThreads((prev) => {
      if (!prev.has(topId)) return prev;
      const next = new Set(prev);
      next.delete(topId);
      return next;
    });
  }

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
      setItems((prev) => [{ ...comment, replies: [] }, ...prev]);
      setTotal((prev) => prev + 1);
      setContent('');
    } catch (err) {
      setSubmitError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  function openReplyForm(parent: Comment): void {
    if (!isAuthenticated) return;
    setReplyingTo(parent.id);
    setReplyContent(`@${parent.author.username} `);
    setReplyError(null);
  }

  function closeReplyForm(): void {
    setReplyingTo(null);
    setReplyContent('');
    setReplyError(null);
  }

  async function handleReplySubmit(
    e: FormEvent<HTMLFormElement>,
    targetId: number,
    topLevelId: number
  ): Promise<void> {
    e.preventDefault();
    if (replySubmitting) return;

    const trimmed = replyContent.trim();
    if (!trimmed) {
      setReplyError('回复内容不能为空');
      return;
    }
    if (trimmed.length > MAX_CONTENT) {
      setReplyError(`回复长度不能超过 ${MAX_CONTENT}`);
      return;
    }

    setReplySubmitting(true);
    setReplyError(null);
    try {
      const reply = await createComment(postId, trimmed, targetId);
      setItems((prev) =>
        prev.map((top) =>
          top.id === topLevelId
            ? { ...top, replies: [...(top.replies ?? []), reply] }
            : top
        )
      );
      expandThread(topLevelId);
      closeReplyForm();
    } catch (err) {
      setReplyError(extractApiError(err));
    } finally {
      setReplySubmitting(false);
    }
  }

  async function handleDelete(
    comment: Comment,
    topLevelId: number | null
  ): Promise<void> {
    if (deletingId !== null) return;
    const confirmed = window.confirm('确认删除这条评论？');
    if (!confirmed) return;

    setDeletingId(comment.id);
    try {
      await deleteComment(comment.id);
      if (topLevelId === null) {
        // top-level: drop from list; total reflects top-level count
        setItems((prev) => prev.filter((c) => c.id !== comment.id));
        setTotal((prev) => Math.max(0, prev - 1));
      } else {
        // reply: only remove from its parent
        setItems((prev) =>
          prev.map((top) =>
            top.id === topLevelId
              ? {
                  ...top,
                  replies: (top.replies ?? []).filter((r) => r.id !== comment.id),
                }
              : top
          )
        );
      }
    } catch (err) {
      setListError(extractApiError(err));
    } finally {
      setDeletingId(null);
    }
  }

  function renderComment(
    comment: Comment,
    topLevelId: number | null
  ): React.ReactNode {
    const canDelete =
      (user?.id === comment.author.id || user?.id === postAuthorId) && isAuthenticated;
    const long = isLongContent(comment.content);
    const expanded = expandedBodies.has(comment.id);
    const clamped = long && !expanded;
    return (
      <>
        <div className="comment-header">
          <Avatar
            username={comment.author.username}
            avatar={comment.author.avatar}
            size={28}
          />
          <span className="comment-author">{comment.author.username}</span>
          <span className="comment-time">{formatDateTime(comment.created_at)}</span>
          <div className="comment-actions">
            {isAuthenticated && (
              <button
                type="button"
                className="comment-reply"
                onClick={() => openReplyForm(comment)}
              >
                回复
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                className="comment-delete"
                onClick={() => handleDelete(comment, topLevelId)}
                disabled={deletingId === comment.id}
              >
                {deletingId === comment.id ? '删除中…' : '删除'}
              </button>
            )}
          </div>
        </div>
        <div className={clamped ? 'comment-body comment-body-clamped' : 'comment-body'}>
          {comment.content}
        </div>
        {long && (
          <button
            type="button"
            className="comment-body-toggle"
            onClick={() => toggleBody(comment.id)}
            aria-expanded={expanded}
          >
            {expanded ? '收起' : '展开更多'}
          </button>
        )}
      </>
    );
  }

  const hasMore = items.length < total;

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
        {items.map((top) => (
          <li key={top.id} className="comment-item">
            {renderComment(top, null)}

            {replyingTo === top.id && (
              <form
                className="comment-reply-form"
                onSubmit={(e) => handleReplySubmit(e, top.id, top.id)}
                noValidate
              >
                <textarea
                  className="comment-input"
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  maxLength={MAX_CONTENT}
                  placeholder="写下你的回复…"
                  rows={2}
                  disabled={replySubmitting}
                  autoFocus
                />
                <div className="comment-form-footer">
                  <span className="comment-char-count">
                    {replyContent.length} / {MAX_CONTENT}
                  </span>
                  <button type="button" onClick={closeReplyForm} disabled={replySubmitting}>
                    取消
                  </button>
                  <button type="submit" className="primary" disabled={replySubmitting}>
                    {replySubmitting ? '发送中…' : '发送回复'}
                  </button>
                </div>
                {replyError && <p className="form-error" role="alert">{replyError}</p>}
              </form>
            )}

            {top.replies && top.replies.length > 0 && (
              <button
                type="button"
                className="comment-thread-toggle"
                onClick={() => toggleThread(top.id)}
                aria-expanded={!collapsedThreads.has(top.id)}
              >
                <span className="comment-thread-toggle-caret" aria-hidden="true">
                  {collapsedThreads.has(top.id) ? '▶' : '▼'}
                </span>
                {collapsedThreads.has(top.id)
                  ? `展开 ${top.replies.length} 条回复`
                  : `收起 ${top.replies.length} 条回复`}
              </button>
            )}

            {top.replies && top.replies.length > 0 && !collapsedThreads.has(top.id) && (
              <ul className="comment-reply-list">
                {top.replies.map((r) => (
                  <li key={r.id} className="comment-item comment-item-reply">
                    {renderComment(r, top.id)}

                    {replyingTo === r.id && (
                      <form
                        className="comment-reply-form"
                        onSubmit={(e) => handleReplySubmit(e, r.id, top.id)}
                        noValidate
                      >
                        <textarea
                          className="comment-input"
                          value={replyContent}
                          onChange={(e) => setReplyContent(e.target.value)}
                          maxLength={MAX_CONTENT}
                          placeholder="写下你的回复…"
                          rows={2}
                          disabled={replySubmitting}
                          autoFocus
                        />
                        <div className="comment-form-footer">
                          <span className="comment-char-count">
                            {replyContent.length} / {MAX_CONTENT}
                          </span>
                          <button type="button" onClick={closeReplyForm} disabled={replySubmitting}>
                            取消
                          </button>
                          <button type="submit" className="primary" disabled={replySubmitting}>
                            {replySubmitting ? '发送中…' : '发送回复'}
                          </button>
                        </div>
                        {replyError && <p className="form-error" role="alert">{replyError}</p>}
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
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
