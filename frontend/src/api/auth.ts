import { apiClient, unwrap } from './client';
import type { ApiResponse, LoginResult, User } from '../types/api';

export interface LoginPayload {
  username: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export async function loginRequest(payload: LoginPayload): Promise<LoginResult> {
  const { data } = await apiClient.post<ApiResponse<LoginResult>>('/auth/login', payload);
  return unwrap(data);
}

export async function registerRequest(payload: RegisterPayload): Promise<User> {
  const { data } = await apiClient.post<ApiResponse<{ user: User }>>('/auth/register', payload);
  return unwrap(data).user;
}
