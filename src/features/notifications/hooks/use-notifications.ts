import { useInfiniteQuery, useMutation } from '@tanstack/react-query';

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

const refresh = () => queryClient.invalidateQueries({ queryKey: notificationKeys.all });

export function useMarkRead() {
  return useMutation({ mutationFn: markNotificationRead, onSuccess: refresh });
}

export function useMarkAllRead() {
  return useMutation({ mutationFn: markAllNotificationsRead, onSuccess: refresh });
}

export function useDeleteAll() {
  return useMutation({ mutationFn: deleteAllNotifications, onSuccess: refresh });
}

export function useUpdatePrefs() {
  return useMutation({
    mutationFn: updateNotificationPrefs,
    onSuccess: (me) => useAuthStore.getState().setUser(me),
  });
}
