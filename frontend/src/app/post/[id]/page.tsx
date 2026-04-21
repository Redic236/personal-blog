import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import { markdownRehypePlugins } from '@/lib/markdownPlugins';

import { serverGetPost } from '@/lib/serverApi';
import { Avatar } from '@/components/Avatar';
import { CommentSection } from '@/components/CommentSection';
import { PostLikeBar } from './PostLikeBar';
import { PostOwnerActions } from './PostOwnerActions';
import { PostViewRecorder } from './PostViewRecorder';

interface PageParams {
  params: Promise<{ id: string }>;
}

export const revalidate = 60;

function summarize(content: string, max = 160): string {
  const flat = content.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  return flat.slice(0, max).trimEnd() + '…';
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

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { id } = await params;
  const postId = Number.parseInt(id, 10);
  if (!Number.isInteger(postId) || postId <= 0) {
    return { title: '文章不存在' };
  }
  const post = await serverGetPost(postId, { revalidate: 60 });
  if (!post || post.status !== 'published') {
    return { title: '文章不存在', robots: { index: false, follow: false } };
  }
  const description = summarize(post.content);
  return {
    title: post.title,
    description,
    openGraph: {
      title: post.title,
      description,
      type: 'article',
      publishedTime: post.created_at,
      modifiedTime: post.updated_at,
      authors: [post.author.username],
      ...(post.cover ? { images: [{ url: post.cover }] } : {}),
    },
  };
}

export default async function PostDetailPage({ params }: PageParams) {
  const { id } = await params;
  const postId = Number.parseInt(id, 10);
  if (!Number.isInteger(postId) || postId <= 0) notFound();

  const post = await serverGetPost(postId, { revalidate: 60 });
  if (!post || post.status !== 'published') notFound();

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: summarize(post.content),
    datePublished: post.created_at,
    dateModified: post.updated_at,
    author: { '@type': 'Person', name: post.author.username },
    ...(post.cover ? { image: post.cover } : {}),
  };

  return (
    <article className="post-detail">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(ld).replace(/</g, '\\u003c'),
        }}
      />

      {post.cover && (
        <div className="post-detail-cover-wrap">
          <Image
            className="post-detail-cover"
            src={post.cover}
            alt={`文章封面：${post.title}`}
            width={1200}
            height={630}
            priority
            unoptimized
          />
        </div>
      )}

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
          <PostLikeBar
            postId={post.id}
            initialLiked={post.likedByMe}
            initialCount={post.likesCount}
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

        <PostOwnerActions
          postId={post.id}
          postTitle={post.title}
          authorId={post.author.id}
        />
      </header>

      <div className="post-content">
        <ReactMarkdown rehypePlugins={markdownRehypePlugins}>{post.content}</ReactMarkdown>
      </div>

      <PostViewRecorder postId={post.id} />
      <CommentSection postId={post.id} postAuthorId={post.author.id} />
    </article>
  );
}
