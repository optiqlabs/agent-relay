import type { FileInfo, Serialized, SharedFile } from '@agentrelay/shared';
import { ApiError } from '../errors/api.error';
import { request } from './http.client';

/** Adds a file to a thread. It goes out with the owner's next message. */
export async function uploadFile(threadId: string, file: File): Promise<FileInfo> {
  const { url } = await request<{ url: string }>(
    'POST',
    `/threads/${encodeURIComponent(threadId)}/files`,
    { name: file.name, summary: '' },
  );
  const response = await fetch(url, { method: 'PUT', body: file }).catch(() => null);
  if (!response?.ok) {
    const answer = (await response?.json().catch(() => null)) as { message?: string } | null;
    throw new ApiError(
      response?.status ?? 0,
      `${file.name} was not added. ${answer?.message ?? 'Check your connection and try again.'}`,
    );
  }
  return (await response.json()) as FileInfo;
}

export const removeFile = (fileId: string) =>
  request('DELETE', `/files/${encodeURIComponent(fileId)}`);

export const fetchFiles = () => request<Serialized<SharedFile[]>>('GET', '/files');

export const downloadAddress = (fileId: string) => `/api/files/${encodeURIComponent(fileId)}`;

export const previewAddress = (fileId: string) => `${downloadAddress(fileId)}/preview`;

export async function fetchText(fileId: string): Promise<string> {
  const response = await fetch(previewAddress(fileId)).catch(() => null);
  if (!response?.ok) {
    throw new ApiError(response?.status ?? 0, 'The file could not be loaded. Try again.');
  }
  return response.text();
}
