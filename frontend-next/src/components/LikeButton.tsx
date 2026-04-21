'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { togglePostLike } from '@/api/posts';
import { extractApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';

interface LikeButtonProps {
  postId: number;
  liked: boolean;
  count: number;
  onChange?: (liked: boolean, count: number) => void;
  compact?: boolean;
}

export function LikeButton({
  postId,
  liked,
  count,
  onChange,
  compact = false,
}: LikeButtonProps) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick(e: React.MouseEvent<HTMLButtonElement>): Promise<void> {
    e.preventDefault();
    e.stopPropagation();
    if (pending) return;

    if (!isAuthenticated) {
      const from = encodeURIComponent(pathname ?? '/');
      router.push(`/login?from=${from}`);
      return;
    }

    const optimisticLiked = !liked;
    const optimisticCount = count + (optimisticLiked ? 1 : -1);
    onChange?.(optimisticLiked, Math.max(0, optimisticCount));

    setPending(true);
    setError(null);
    try {
      const result = await togglePostLike(postId);
      onChange?.(result.liked, result.likesCount);
    } catch (err) {
      onChange?.(liked, count);
      setError(extractApiError(err));
    } finally {
      setPending(false);
    }
  }

  const className = [
    'like-button',
    compact ? 'like-button-compact' : '',
    liked ? 'liked' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={className}
      onClick={handleClick}
      disabled={pending}
      aria-pressed={liked}
      title={error ?? (liked ? '取消点赞' : '点赞')}
    >
      <span className="like-icon" aria-hidden="true">
        {liked ? '❤' : '♡'}
      </span>
      <span className="like-count">{count}</span>
    </button>
  );
}
