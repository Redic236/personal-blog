import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { deletePost, getPost, recordPostView } from '../api/posts';
import { extractApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { LikeButton } from '../components/LikeButton';
import { CommentSection } from '../components/CommentSection';
import { Avatar } from '../components/Avatar';
import type { Post } from '../types/api';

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

export function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const recordedViewFor = useRef<number | null>(null);

  const postId = Number.parseInt(id ?? '', 10);
  const validId = Number.isInteger(postId) && postId > 0;

  useEffect(() => {
    if (!validId) {
      setError('文章 ID 无效');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    getPost(postId)
      .then((result) => {
        if (cancelled) return;
        setPost(result);

        if (result.status === 'published' && recordedViewFor.current !== postId) {
          recordedViewFor.current = postId;
          recordPostView(postId)
            .then((views) => {
              if (!cancelled) {
                setPost((prev) => (prev && prev.id === postId ? { ...prev, views } : prev));
              }
            })
            .catch(() => {
              // non-fatal: leave view count as-is
            });
        }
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
  }, [postId, validId]);

  async function handleDelete(): Promise<void> {
    if (!post || deleting) return;
    const confirmed = window.confirm(`确认删除文章「${post.title}」？此操作不可恢复。`);
    if (!confirmed) return;

    setDeleting(true);
    try {
      await deletePost(post.id);
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractApiError(err));
      setDeleting(false);
    }
  }

  if (loading) return <p className="home-empty">加载中…</p>;
  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (!post) return <p className="home-empty">文章不存在</p>;

  const isOwner = user?.id === post.author.id;

  return (
    <article className="post-detail">
      {post.cover && <img className="post-detail-cover" src={post.cover} alt="" />}

      <header className="post-detail-header">
        <h1>{post.title}</h1>
        <div className="post-detail-meta">
          {post.category && <span className="post-card-category">{post.category}</span>}
          <Avatar username={post.author.username} avatar={post.author.avatar} size={24} />
          <span>{post.author.username}</span>
          <span>·</span>
          <span>{formatDateTime(post.created_at)}</span>
          <span>·</span>
          <span>{post.views} 次浏览</span>
          <LikeButton
            postId={post.id}
            liked={post.likedByMe}
            count={post.likesCount}
            onChange={(liked, likesCount) =>
              setPost((prev) => (prev ? { ...prev, likedByMe: liked, likesCount } : prev))
            }
          />
        </div>
        {post.tags && post.tags.length > 0 && (
          <div className="post-detail-tags">
            {post.tags.map((tag) => (
              <span key={tag} className="post-detail-tag">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {isOwner && (
          <div className="post-detail-actions">
            <button type="button" onClick={() => navigate(`/write?id=${post.id}`)}>
              编辑
            </button>
            <button
              type="button"
              className="danger"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? '删除中…' : '删除'}
            </button>
          </div>
        )}
      </header>

      <div className="post-content">
        <ReactMarkdown>{post.content}</ReactMarkdown>
      </div>

      {post.status === 'published' && (
        <CommentSection postId={post.id} postAuthorId={post.author.id} />
      )}
    </article>
  );
}
