import type { ApiResponse, ArchiveGroup, Post, PostListResult } from '@/types/api';

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3000';

interface FetchOpts {
  revalidate?: number;
  tags?: string[];
}

async function serverFetch<T>(path: string, opts: FetchOpts = {}): Promise<ApiResponse<T>> {
  const url = `${BACKEND_URL}${path}`;
  const nextConfig: { revalidate?: number; tags?: string[] } = {};
  if (opts.revalidate !== undefined) nextConfig.revalidate = opts.revalidate;
  if (opts.tags !== undefined) nextConfig.tags = opts.tags;

  try {
    const init: RequestInit & { next?: { revalidate?: number; tags?: string[] } } = {};
    if (Object.keys(nextConfig).length > 0) {
      init.next = nextConfig;
    } else {
      init.cache = 'no-store';
    }
    const res = await fetch(url, init);
    const text = await res.text();
    const json = text ? (JSON.parse(text) as ApiResponse<T>) : null;
    if (!res.ok && !json) {
      return { success: false, data: null, error: `HTTP ${res.status}` };
    }
    return json ?? { success: false, data: null, error: 'Empty response' };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'fetch failed';
    return { success: false, data: null, error: message };
  }
}

export async function serverGetPost(id: number, opts?: FetchOpts): Promise<Post | null> {
  const res = await serverFetch<{ post: Post }>(`/api/posts/${id}`, opts);
  if (!res.success || !res.data) return null;
  return res.data.post;
}

export async function serverListPublishedPosts(params: {
  page: number;
  pageSize: number;
  category?: string;
  keyword?: string;
  yearMonth?: string;
}): Promise<PostListResult> {
  const qs = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.category) qs.set('category', params.category);
  if (params.keyword) qs.set('keyword', params.keyword);
  if (params.yearMonth) qs.set('yearMonth', params.yearMonth);
  const res = await serverFetch<PostListResult>(`/api/posts?${qs.toString()}`);
  return (
    res.data ?? { items: [], total: 0, page: params.page, pageSize: params.pageSize }
  );
}

export async function serverGetArchiveGroups(): Promise<ArchiveGroup[]> {
  const res = await serverFetch<{ groups: ArchiveGroup[] }>('/api/posts/archive');
  return res.success && res.data ? res.data.groups : [];
}

export async function serverListAllPublished(pageSize = 200): Promise<Post[]> {
  const all: Post[] = [];
  let page = 1;
  while (true) {
    const result = await serverListPublishedPosts({ page, pageSize });
    all.push(...result.items);
    if (result.items.length < pageSize || all.length >= result.total) break;
    page += 1;
    if (page > 50) break; // safety cap — 10k posts max
  }
  return all;
}
