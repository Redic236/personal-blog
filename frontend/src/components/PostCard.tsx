'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { LikeButton } from './LikeButton';
import { Avatar } from './Avatar';
import type { Post } from '@/types/api';

interface PostCardProps {
  post: Post;
  onLikeChange?: (postId: number, liked: boolean, likesCount: number) => void;
  priority?: boolean;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

export function PostCard({ post, onLikeChange, priority = false }: PostCardProps) {
  const [liked, setLiked] = useState(post.likedByMe);
  const [count, setCount] = useState(post.likesCount);

  return (
    <article className="post-card">
      <Link className="post-card-link" href={`/post/${post.id}`}>
        {post.cover ? (
          <Image
            className="post-card-cover"
            src={post.cover}
            alt=""
            width={280}
            height={200}
            loading={priority ? 'eager' : 'lazy'}
            priority={priority}
            unoptimized={post.cover.startsWith('/uploads/')}
          />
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
          liked={liked}
          count={count}
          compact
          onChange={(nextLiked, nextCount) => {
            setLiked(nextLiked);
            setCount(nextCount);
            onLikeChange?.(post.id, nextLiked, nextCount);
          }}
        />
      </div>
    </article>
  );
}
