'use client';

import { useEffect, useState } from 'react';
import { getPost } from '@/api/posts';
import { LikeButton } from '@/components/LikeButton';
import { useAuth } from '@/auth/AuthContext';

interface PostLikeBarProps {
  postId: number;
  initialLiked: boolean;
  initialCount: number;
}

export function PostLikeBar({ postId, initialLiked, initialCount }: PostLikeBarProps) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const { isAuthenticated, hydrated } = useAuth();

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return;
    let cancelled = false;
    getPost(postId)
      .then((fresh) => {
        if (cancelled) return;
        setLiked(fresh.likedByMe);
        setCount(fresh.likesCount);
      })
      .catch(() => {
        // keep server-rendered values on failure
      });
    return () => {
      cancelled = true;
    };
  }, [hydrated, isAuthenticated, postId]);

  return (
    <LikeButton
      postId={postId}
      liked={liked}
      count={count}
      onChange={(nextLiked, nextCount) => {
        setLiked(nextLiked);
        setCount(nextCount);
      }}
    />
  );
}
