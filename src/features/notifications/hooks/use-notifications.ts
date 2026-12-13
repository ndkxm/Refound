import { useInfiniteQuery, useMutation } from '@tanstack/react-query';

import { chatListKey } from '@/features/claims/utils/chat-cache';
import { queryClient } from '@/lib/query-client';
import { useAuthStore } from '@/stores/auth-store';

import {
  deleteAllNotifications,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPrefs,
} from '../api/notifications-api';

/** Khóa `['notifications']`: sự kiện WebSocket `notification.created` tải lại đúng chỗ này (`ws-events.ts`). */
export const notificationKeys = { all: ['notifications'] as const };

export function useNotifications() {
  return useInfiniteQuery({
    queryKey: notificationKeys.all,
    queryFn: ({ pageParam }) => listNotifications(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}

/** Đọc hay xóa thông báo cũng đổi chấm chưa đọc ở tab Chat (lấy từ thông báo chat). */
export const refreshNotifications = () => {
  void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
  void queryClient.invalidateQueries({ queryKey: chatListKey });
};

export function useMarkRead() {
  return useMutation({ mutationFn: markNotificationRead, onSuccess: refreshNotifications });
}

export function useMarkAllRead() {
  return useMutation({ mutationFn: markAllNotificationsRead, onSuccess: refreshNotifications });
}

export function useDeleteAll() {
  return useMutation({ mutationFn: deleteAllNotifications, onSuccess: refreshNotifications });
}

export function useUpdatePrefs() {
  return useMutation({
    mutationFn: updateNotificationPrefs,
    onSuccess: (me) => useAuthStore.getState().setUser(me),
  });
}
