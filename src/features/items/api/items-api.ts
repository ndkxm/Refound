import { api } from '@/lib/api-client';
import type {
  Category,
  ItemDetail,
  ItemOwner,
  ItemSecret,
  ItemSummary,
  ItemType,
  Page,
} from '@/types/api';

export type ItemListParams = {
  type?: ItemType;
  /** `[minLng, minLat, maxLng, maxLat]`, cùng thứ tự với `bounds` của MapLibre. */
  bbox?: [number, number, number, number];
  cursor?: string | null;
  limit?: number;
};

function query(params: Record<string, string | number | undefined | null>) {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

/** Tin đang mở, mới nhất trước (06 §6.2, ghi chú P0-06). */
export const listItems = ({ type, bbox, cursor, limit }: ItemListParams) =>
  api<Page<ItemSummary>>(
    `/items${query({ type, bbox: bbox?.map((n) => n.toFixed(5)).join(','), cursor, limit })}`,
  );

export const getItem = (id: string) => api<ItemDetail>(`/items/${id}`);

export const listMyItems = (cursor?: string | null) =>
  api<Page<ItemOwner>>(`/me/items${query({ cursor, limit: 20 })}`);

export const getItemSecret = (id: string) => api<ItemSecret>(`/items/${id}/secret`);

export const getCategories = () => api<Category[]>('/categories');

/** Một ảnh đã thu nhỏ: byte JPEG của ảnh lớn và ảnh nhỏ. */
export type UploadImage = { full: Uint8Array; thumb: Uint8Array };

/**
 * Phần file cho `expo/fetch` (fetch mặc định từ SDK 58): nó nhận chuỗi, Blob, hoặc đối tượng có `bytes()`,
 * và **không** nhận `{ uri, name, type }` kiểu React Native cũ (ném lỗi trước khi gửi, app báo nhầm là
 * mất mạng). Nếu bật lại fetch của React Native (`EXPO_PUBLIC_USE_RN_FETCH`) thì phải đổi lại chỗ này.
 */
export const jpegPart = (bytes: Uint8Array, name: string) =>
  ({ name, type: 'image/jpeg', bytes: async () => bytes }) as unknown as Blob;

/**
 * `POST /items` multipart (hợp đồng ở ghi chú P0-05): phần `data` là chuỗi JSON, ảnh gửi bằng các phần
 * `full` và `thumb` lặp lại theo thứ tự vị trí.
 */
export function createItem(data: Record<string, unknown>, images: UploadImage[], force = false) {
  const form = new FormData();
  form.append('data', JSON.stringify(data));
  images.forEach((img, i) => {
    form.append('full', jpegPart(img.full, `${i}.jpg`));
    form.append('thumb', jpegPart(img.thumb, `${i}_thumb.jpg`));
  });
  return api<ItemOwner>(`/items${force ? '?force=true' : ''}`, {
    method: 'POST',
    body: form,
    timeoutMs: 90_000,
  });
}
