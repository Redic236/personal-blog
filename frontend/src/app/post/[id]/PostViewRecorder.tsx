'use client';

import { useEffect, useRef } from 'react';
import { recordPostView } from '@/api/posts';

interface PostViewRecorderProps {
  postId: number;
}

export function PostViewRecorder({ postId }: PostViewRecorderProps) {
  const recorded = useRef<number | null>(null);

  useEffect(() => {
    if (recorded.current === postId) return;
    recorded.current = postId;
    recordPostView(postId).catch(() => {
      // non-fatal
    });
  }, [postId]);

  return null;
}
