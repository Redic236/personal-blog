import { apiClient, unwrap } from './client';
import type {
  ApiResponse,
  ArchiveGroup,
  LikeToggleResult,
  Post,
  PostListResult,
  PostStatus,
} from '../types/api';

export interface ListPostsParams {
  page: number;
  pageSize: number;
  category?: string | null;
  keyword?: string | null;
  yearMonth?: string | null;
}

export async function listPosts(params: ListPostsParams): Promise<PostListResult> {
  const query: Record<string, string | number> = {
    page: params.page,
    pageSize: params.pageSize,
  };
  if (params.category) query.category = params.category;
  if (params.keyword) query.keyword = params.keyword;
  if (params.yearMonth) query.yearMonth = params.yearMonth;

  const { data } = await apiClient.get<ApiResponse<PostListResult>>('/posts', {
    params: query,
  });
  return unwrap(data);
}

export async function getArchiveGroups(): Promise<ArchiveGroup[]> {
  const { data } = await apiClient.get<ApiResponse<{ groups: ArchiveGroup[] }>>(
    '/posts/archive'
  );
  return unwrap(data).groups;
}

export async function getPost(id: number): Promise<Post> {
  const { data } = await apiClient.get<ApiResponse<{ post: Post }>>(`/posts/${id}`);
  return unwrap(data).post;
}

export async function deletePost(id: number): Promise<void> {
  const { data } = await apiClient.delete<ApiResponse<{ id: number }>>(`/posts/${id}`);
  unwrap(data);
}

export interface PostPayload {
  title: string;
  content: string;
  cover?: string | null;
  category?: string | null;
  tags?: string[] | null;
  status?: PostStatus;
}

export type MineStatusFilter = 'draft' | 'published' | 'all';

export interface ListMinePostsParams {
  page: number;
  pageSize: number;
  status?: MineStatusFilter;
}

export async function listMinePosts(params: ListMinePostsParams): Promise<PostListResult> {
  const query: Record<string, string | number> = {
    page: params.page,
    pageSize: params.pageSize,
  };
  if (params.status) query.status = params.status;

  const { data } = await apiClient.get<ApiResponse<PostListResult>>('/posts/mine', {
    params: query,
  });
  return unwrap(data);
}

export async function createPost(payload: PostPayload): Promise<Post> {
  const { data } = await apiClient.post<ApiResponse<{ post: Post }>>('/posts', payload);
  return unwrap(data).post;
}

export async function updatePost(id: number, payload: Partial<PostPayload>): Promise<Post> {
  const { data } = await apiClient.put<ApiResponse<{ post: Post }>>(`/posts/${id}`, payload);
  return unwrap(data).post;
}

export async function togglePostLike(id: number): Promise<LikeToggleResult> {
  const { data } = await apiClient.post<ApiResponse<LikeToggleResult>>(`/posts/${id}/like`);
  return unwrap(data);
}

export async function recordPostView(id: number): Promise<number> {
  const { data } = await apiClient.post<ApiResponse<{ views: number }>>(`/posts/${id}/view`);
  return unwrap(data).views;
}
