import { api } from '@/lib/api-client';
import type { GeoPoint, Tag, TagDetail } from '@/types/api';

export const listTags = () => api<Tag[]>('/tags');

export const getTag = (id: string) => api<TagDetail>(`/tags/${id}`);

export const createTag = (label: string) => api<Tag>('/tags', { method: 'POST', body: { label } });

export const deleteTag = (id: string) => api<void>(`/tags/${id}`, { method: 'DELETE' });

/** Người nhặt gửi lời nhắn cho chủ nhãn; server chỉ trả id lượt quét (cũng là id cuộc chat), không gì về chủ. */
export const scanTag = (code: string, message: string, location: GeoPoint | null) =>
  api<{ scanId: number }>('/tags/scan', { method: 'POST', body: { code, message, location } });
