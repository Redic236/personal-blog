export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: string | null;
}

export interface User {
  id: number;
  username: string;
  email: string;
  avatar: string | null;
  created_at: string;
}

export interface PostAuthor {
  id: number;
  username: string;
  avatar: string | null;
}

export type PostStatus = 'draft' | 'published';

export interface Post {
  id: number;
  title: string;
  content: string;
  cover: string | null;
  category: string | null;
  tags: string[] | null;
  views: number;
  status: PostStatus;
  created_at: string;
  updated_at: string;
  likesCount: number;
  likedByMe: boolean;
  truncated?: boolean;
  author: PostAuthor;
}

export interface LikeToggleResult {
  liked: boolean;
  likesCount: number;
}

export interface PostListResult {
  items: Post[];
  total: number;
  page: number;
  pageSize: number;
}

export interface LoginResult {
  token: string;
  user: User;
}

export interface ArchiveGroup {
  month: string;
  count: number;
}

export interface CommentAuthor {
  id: number;
  username: string;
  avatar: string | null;
}

export interface Comment {
  id: number;
  post_id: number;
  parent_id: number | null;
  content: string;
  created_at: string;
  author: CommentAuthor;
  replies?: Comment[];
}

export interface CommentListResult {
  items: Comment[];
  total: number;
  page: number;
  pageSize: number;
}
