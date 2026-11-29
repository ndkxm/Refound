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
