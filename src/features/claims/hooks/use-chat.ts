import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { queryClient } from '@/lib/query-client';
import { prepareFull } from '@/features/items/api/prepare-upload';
import { refreshNotifications } from '@/features/notifications/hooks/use-notifications';
import { dismissChatNotification } from '@/features/notifications/utils/chat-notification';
import type { ChatMessage, GeoPoint } from '@/types/api';

import { listChats, listMessages, markChatRead, sendImage, sendMessage } from '../api/claims-api';
import {
  chatKey,
  chatListKey,
  chatPath,
  type ChatRef,
  latestReceivedId,
  withSent,
} from '../utils/chat-cache';

/** Danh sách cuộc chat của tab Chat; tải lại khi có sự kiện WebSocket (`ws-events.ts`). */
export function useChats() {
  return useQuery({ queryKey: chatListKey, queryFn: listChats });
}

const watchAppState = (onChange: () => void) => {
  const sub = AppState.addEventListener('change', onChange);
  return () => sub.remove();
};

/**
 * Đang mở cuộc chat thì mỗi tin mới của người kia được tính là đã đọc và thông báo của cuộc đó bị gỡ khỏi khay. App
 * chạy nền thì chưa tính, vì người dùng chưa thấy tin. Lỗi mạng thì bỏ qua, lần mở sau làm lại.
 */
export function useMarkChatRead({ kind, id }: ChatRef, messages: ChatMessage[] | undefined) {
  const latest = latestReceivedId(messages);
  const visible = useSyncExternalStore(watchAppState, () => AppState.currentState !== 'background');
  useEffect(() => {
    if (latest === null || !visible) return;
    dismissChatNotification({ kind, id }).catch(() => undefined);
    markChatRead({ kind, id })
      .then(refreshNotifications)
      .catch(() => undefined);
  }, [kind, id, latest, visible]);
}

/** Tin nhắn tải lại khi có sự kiện WebSocket; mất kết nối thì vẫn tự tải lại mỗi 15 giây khi đang mở màn. */
export function useMessages(ref: ChatRef) {
  return useQuery({
    queryKey: chatKey(ref),
    queryFn: () => listMessages(chatPath(ref)),
    refetchInterval: 15_000,
  });
}

/** Một tin sắp gửi: chữ, vị trí, hoặc ảnh chọn từ máy (thu về 1024 px trước khi gửi). */
export type Outgoing =
  | { body: string }
  | { location: GeoPoint }
  | { photo: { uri: string; width: number; height: number } };

/**
 * Tin hiện ngay khi bấm gửi (id âm, "Đang gửi…"), rồi thay bằng tin server trả về; không tải lại cả danh sách
 * vì mỗi lượt gọi server tốn vài truy vấn CSDL ở xa. Gửi lỗi thì gỡ tin tạm.
 */
export function useSendMessage(ref: ChatRef) {
  const key = chatKey(ref);
  return useMutation({
    mutationFn: async (m: Outgoing) =>
      'photo' in m
        ? sendImage(chatPath(ref), await prepareFull(m.photo))
        : sendMessage(chatPath(ref), m),
    onMutate: async (m) => {
      await queryClient.cancelQueries({ queryKey: key }); // lượt tải đang chạy về sau sẽ xóa mất tin tạm
      const temp: ChatMessage = {
        id: -Date.now(),
        mine: true,
        body: 'body' in m ? m.body : null,
        imageUrl: 'photo' in m ? m.photo.uri : null, // ảnh trên máy hiện ngay trong lúc tải lên
        location: 'location' in m ? m.location : null,
        createdAt: new Date().toISOString(),
      };
      queryClient.setQueryData<ChatMessage[]>(key, (old) => [...(old ?? []), temp]);
      return { tempId: temp.id };
    },
    onSuccess: (sent, _m, ctx) =>
      queryClient.setQueryData<ChatMessage[]>(key, (old) => withSent(old, ctx.tempId, sent)),
    onError: (_e, _m, ctx) => {
      if (ctx)
        queryClient.setQueryData<ChatMessage[]>(key, (old) =>
          old?.filter((m) => m.id !== ctx.tempId),
        );
    },
  });
}
