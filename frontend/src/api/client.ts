'use client';

import axios, { AxiosError } from 'axios';
import type { ApiResponse } from '@/types/api';

export const TOKEN_STORAGE_KEY = 'blog:token';

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 10_000,
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401 && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export function extractApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<ApiResponse<unknown>>;
    const serverMsg = axiosErr.response?.data?.error;
    if (serverMsg) return serverMsg;
    if (axiosErr.message) return axiosErr.message;
  }
  if (error instanceof Error) return error.message;
  return '请求失败';
}

export function unwrap<T>(response: ApiResponse<T>): T {
  if (!response.success || response.data === null) {
    throw new Error(response.error ?? '请求失败');
  }
  return response.data;
}
