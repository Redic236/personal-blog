import { apiClient, unwrap } from './client';
import type { ApiResponse, Comment, CommentListResult } from '../types/api';

export interface ListCommentsParams {
  postId: number;
  page?: number;
  pageSize?: number;
}

export async function listComments(
  params: ListCommentsParams
): Promise<CommentListResult> {
  const { data } = await apiClient.get<ApiResponse<CommentListResult>>(
    `/posts/${params.postId}/comments`,
    {
      params: {
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 20,
      },
    }
  );
  return unwrap(data);
}

export async function createComment(
  postId: number,
  content: string,
  parentId?: number | null
): Promise<Comment> {
  const payload: { content: string; parentId?: number } = { content };
  if (parentId != null) payload.parentId = parentId;
  const { data } = await apiClient.post<ApiResponse<{ comment: Comment }>>(
    `/posts/${postId}/comments`,
    payload
  );
  return unwrap(data).comment;
}

export async function deleteComment(commentId: number): Promise<void> {
  const { data } = await apiClient.delete<ApiResponse<{ id: number }>>(
    `/comments/${commentId}`
  );
  unwrap(data);
}
