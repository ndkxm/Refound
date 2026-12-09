import { keepPreviousData, useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';

import { ApiError } from '@/lib/api-error';
import { queryClient } from '@/lib/query-client';
import type { Category, ItemDetail, ItemOwner } from '@/types/api';

import {
  closeItem,
  createItem,
  deleteItem,
  editItem,
  getCategories,
  getHeatmap,
  getItem,
  getItemSecret,
  listItems,
  listMyItems,
  markItemFound,
  renewItem,
  type UploadImage,
} from '../api/items-api';
import { filterKey, periodFrom, type ExploreFilter } from '../utils/explore-filter';

export const itemKeys = {
  all: ['items'] as const,
  map: (f: ExploreFilter, bbox: string) => ['items', 'map', ...filterKey(f), bbox] as const,
  feed: (f: ExploreFilter) => ['items', 'feed', ...filterKey(f)] as const,
  detail: (id: string) => ['items', 'detail', id] as const,
  secret: (id: string) => ['items', 'secret', id] as const,
  mine: ['items', 'mine'] as const,
};

/** Tin trong khung bản đồ đang xem; giữ ghim cũ trong lúc tải khung mới cho bản đồ khỏi nháy. */
export function useMapItems(filter: ExploreFilter, bbox: [number, number, number, number] | null) {
  const key = bbox ? bbox.map((n) => n.toFixed(3)).join(',') : '';
  const { type, category, period } = filter;
  return useQuery({
    queryKey: itemKeys.map(filter, key),
    queryFn: () =>
      listItems({ type, category, from: periodFrom(period), bbox: bbox ?? undefined, limit: 50 }),
    enabled: !!bbox,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

/** Bản đồ nhiệt theo giờ (FR-HEAT-01). Số liệu thống kê đổi chậm nên giữ 5 phút; không lưu xuống máy. */
export function useHeatmap(hour: number | null, enabled: boolean) {
  return useQuery({
    queryKey: ['stats', 'heatmap', hour ?? 'all'],
    queryFn: () => getHeatmap(hour),
    enabled,
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });
}

/** Danh sách tin mới nhất, cuộn tới đâu tải tới đó. */
export function useItemFeed(filter: ExploreFilter) {
  const { type, category, period } = filter;
  return useInfiniteQuery({
    queryKey: itemKeys.feed(filter),
    queryFn: ({ pageParam }) =>
      listItems({ type, category, from: periodFrom(period), cursor: pageParam, limit: 20 }),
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
      covers,
    }: {
      data: Record<string, unknown>;
      images: UploadImage[];
      force?: boolean;
      covers?: UploadImage[];
    }) => createItem(data, images, force, covers),
    onSuccess: (item: ItemOwner) => {
      queryClient.setQueryData<ItemDetail>(itemKeys.detail(item.id), item);
      void queryClient.invalidateQueries({ queryKey: itemKeys.all });
    },
  });
}

/** Tin vừa đổi: thay bản chi tiết trong cache, tải lại danh sách (bản đồ, Khám phá, "Hồ sơ"). */
function itemChanged(item: ItemOwner) {
  queryClient.setQueryData<ItemDetail>(itemKeys.detail(item.id), item);
  void queryClient.invalidateQueries({ queryKey: itemKeys.all });
}

/** 409: tin đã đổi trạng thái ở nơi khác (bị claim, hết hạn…). Tải lại để nút hiện đúng trạng thái mới. */
function reloadOnConflict(id: string) {
  return (e: Error) => {
    if (e instanceof ApiError && e.status === 409)
      void queryClient.invalidateQueries({ queryKey: itemKeys.detail(id) });
  };
}

export function useEditItem(id: string) {
  return useMutation({
    mutationFn: (patch: Record<string, unknown>) => editItem(id, patch),
    onSuccess: (item) => {
      itemChanged(item);
      void queryClient.invalidateQueries({ queryKey: itemKeys.secret(id) });
    },
    onError: reloadOnConflict(id),
  });
}

export type ItemCommand =
  { kind: 'close'; reason: string } | { kind: 'markFound' } | { kind: 'renew' };

/** Đóng, báo đã tìm thấy, gia hạn: cùng trả `ItemOwnerDto` mới. */
export function useItemCommand(id: string) {
  return useMutation({
    mutationFn: (cmd: ItemCommand) =>
      cmd.kind === 'close'
        ? closeItem(id, cmd.reason)
        : cmd.kind === 'markFound'
          ? markItemFound(id)
          : renewItem(id),
    onSuccess: itemChanged,
    onError: reloadOnConflict(id),
  });
}

export function useDeleteItem(id: string) {
  return useMutation({
    mutationFn: () => deleteItem(id),
    // Không tải lại chi tiết của chính tin này: màn chi tiết còn mở sẽ nhận 404 trước khi kịp quay lại.
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: itemKeys.all,
        predicate: (q) => q.queryKey[2] !== id,
      }),
    onError: reloadOnConflict(id),
  });
}
