import { keepPreviousData, useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';

import { queryClient } from '@/lib/query-client';
import type { Category, ItemDetail, ItemOwner, ItemType } from '@/types/api';

import {
  createItem,
  getCategories,
  getItem,
  getItemSecret,
  listItems,
  listMyItems,
  type UploadImage,
} from '../api/items-api';

export const itemKeys = {
  all: ['items'] as const,
  map: (type: ItemType | undefined, bbox: string) => ['items', 'map', type ?? 'all', bbox] as const,
  feed: (type: ItemType | undefined) => ['items', 'feed', type ?? 'all'] as const,
  detail: (id: string) => ['items', 'detail', id] as const,
  secret: (id: string) => ['items', 'secret', id] as const,
  mine: ['items', 'mine'] as const,
};

/** Tin trong khung bản đồ đang xem; giữ ghim cũ trong lúc tải khung mới cho bản đồ khỏi nháy. */
export function useMapItems(
  type: ItemType | undefined,
  bbox: [number, number, number, number] | null,
) {
  const key = bbox ? bbox.map((n) => n.toFixed(3)).join(',') : '';
  return useQuery({
    queryKey: itemKeys.map(type, key),
    queryFn: () => listItems({ type, bbox: bbox ?? undefined, limit: 50 }),
    enabled: !!bbox,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

/** Danh sách tin mới nhất, cuộn tới đâu tải tới đó. */
export function useItemFeed(type: ItemType | undefined) {
  return useInfiniteQuery({
    queryKey: itemKeys.feed(type),
    queryFn: ({ pageParam }) => listItems({ type, cursor: pageParam, limit: 20 }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useItem(id: string) {
  return useQuery({ queryKey: itemKeys.detail(id), queryFn: () => getItem(id) });
}

/** Câu hỏi kín và đáp án: chỉ tác giả tin `found` gọi được (BR-02). */
export function useItemSecret(id: string, enabled: boolean) {
  return useQuery({ queryKey: itemKeys.secret(id), queryFn: () => getItemSecret(id), enabled });
}

export function useMyItems() {
  return useInfiniteQuery({
    queryKey: itemKeys.mine,
    queryFn: ({ pageParam }) => listMyItems(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}

/** Danh mục gần như không đổi: tải một lần mỗi phiên. */
export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: getCategories, staleTime: Infinity });
}

/** Tra tên danh mục; chưa tải xong thì trả mã. */
export function useCategoryName() {
  const { data } = useCategories();
  return (code: string) => data?.find((c: Category) => c.code === code)?.nameVi ?? code;
}

export function useCreateItem() {
  return useMutation({
    mutationFn: ({
      data,
      images,
      force,
    }: {
      data: Record<string, unknown>;
      images: UploadImage[];
      force?: boolean;
    }) => createItem(data, images, force),
    onSuccess: (item: ItemOwner) => {
      queryClient.setQueryData<ItemDetail>(itemKeys.detail(item.id), item);
      void queryClient.invalidateQueries({ queryKey: itemKeys.all });
    },
  });
}
