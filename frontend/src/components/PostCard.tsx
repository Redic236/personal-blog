'use client';

import Link from 'next/link';
import { LikeButton } from './LikeButton';
import { Avatar } from './Avatar';
import type { Post } from '@/types/api';

interface PostCardProps {
  post: Post;
  onLikeChange?: (postId: number, liked: boolean, likesCount: number) => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

export function PostCard({ post, onLikeChange }: PostCardProps) {
  return (
    <article className="post-card">
      <Link className="post-card-link" href={`/post/${post.id}`}>
        {post.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="post-card-cover" src={post.cover} alt="" loading="lazy" />
        ) : (
          <div className="post-card-cover post-card-cover-placeholder" aria-hidden="true" />
        )}
        <div className="post-card-body">
          <h2 className="post-card-title">{post.title}</h2>
          <div className="post-card-meta">
            {post.category && <span className="post-card-category">{post.category}</span>}
            <Avatar username={post.author.username} avatar={post.author.avatar} size={20} />
            <span>{post.author.username}</span>
            <span>·</span>
            <span>{formatDate(post.created_at)}</span>
            <span>·</span>
            <span>{post.views} 次浏览</span>
          </div>
        </div>
      </Link>
      <div className="post-card-actions">
        <LikeButton
          postId={post.id}
          liked={post.likedByMe}
          count={post.likesCount}
          compact
          onChange={(liked, count) => onLikeChange?.(post.id, liked, count)}
        />
      </div>
    </article>
  );
}
