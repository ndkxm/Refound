import { jpegPart } from '@/features/items/api/items-api';
import { api } from '@/lib/api-client';
import type { GeoPoint, ItemType, SearchResponse } from '@/types/api';

export type SearchParams = {
  /** Loại tin cần tìm: người mất tìm `found`, người nhặt tìm `lost`. */
  type: ItemType;
  text?: string;
  location?: GeoPoint;
  radiusM?: number;
};

/** `POST /search` multipart (06 §6.2): `data` là chuỗi JSON, `image` là JPEG đã thu nhỏ (không bắt buộc). */
export function search(params: SearchParams, image?: Uint8Array) {
  const form = new FormData();
  form.append('data', JSON.stringify(params));
  if (image) form.append('image', jpegPart(image, 'query.jpg'));
  return api<SearchResponse>('/search', { method: 'POST', body: form, timeoutMs: 60_000 });
}
