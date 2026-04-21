'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { deletePost } from '@/api/posts';
import { extractApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { useToast } from '@/components/Toast';

interface PostOwnerActionsProps {
  postId: number;
  postTitle: string;
  authorId: number;
}

export function PostOwnerActions({ postId, postTitle, authorId }: PostOwnerActionsProps) {
  const { user, hydrated } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!hydrated || user?.id !== authorId) return null;

  async function handleDelete(): Promise<void> {
    if (deleting) return;
    const confirmed = window.confirm(
      `确认删除文章「${postTitle}」？此操作不可恢复。`
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await deletePost(postId);
      toast.show('文章已删除', { type: 'success' });
      router.push('/');
    } catch (err) {
      setError(extractApiError(err));
      setDeleting(false);
    }
  }

  return (
    <div className="post-detail-actions">
      <button type="button" onClick={() => router.push(`/write?id=${postId}`)}>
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
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
