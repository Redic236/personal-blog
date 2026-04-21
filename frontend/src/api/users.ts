import { apiClient, unwrap } from './client';
import type { ApiResponse, User } from '../types/api';

export async function getMe(): Promise<User> {
  const { data } = await apiClient.get<ApiResponse<{ user: User }>>('/users/me');
  return unwrap(data).user;
}

export interface UpdateMePayload {
  avatar?: string | null;
}

export async function updateMe(payload: UpdateMePayload): Promise<User> {
  const { data } = await apiClient.put<ApiResponse<{ user: User }>>('/users/me', payload);
  return unwrap(data).user;
}
