import { api } from '@/lib/api-client';
import type { GeoPoint, Tag, TagDetail } from '@/types/api';

export const listTags = () => api<Tag[]>('/tags');

export const getTag = (id: string) => api<TagDetail>(`/tags/${id}`);

export const createTag = (label: string) => api<Tag>('/tags', { method: 'POST', body: { label } });

export const deleteTag = (id: string) => api<void>(`/tags/${id}`, { method: 'DELETE' });

/** Người nhặt gửi lời nhắn cho chủ nhãn; server không trả gì về chủ nhãn. */
export const scanTag = (code: string, message: string, location: GeoPoint | null) =>
  api<void>('/tags/scan', { method: 'POST', body: { code, message, location } });
