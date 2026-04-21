import { apiClient, unwrap } from './client';
import type { ApiResponse } from '../types/api';

export interface UploadImageResult {
  url: string;
  size: number;
  mimeType: string;
}

export async function uploadImage(file: File): Promise<UploadImageResult> {
  const form = new FormData();
  form.append('image', file);

  const { data } = await apiClient.post<ApiResponse<UploadImageResult>>(
    '/uploads/image',
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return unwrap(data);
}
