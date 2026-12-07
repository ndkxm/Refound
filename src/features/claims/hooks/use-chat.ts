import { useMutation, useQuery } from '@tanstack/react-query';

import { queryClient } from '@/lib/query-client';
import type { ChatMessage } from '@/types/api';

import { listMessages, sendMessage } from '../api/claims-api';
import { withSent } from '../utils/chat-cache';
import { claimKeys } from './use-claims';

/** Tin nhắn tải lại khi có sự kiện WebSocket; mất kết nối thì vẫn tự tải lại mỗi 15 giây khi đang mở màn. */
export function useMessages(claimId: string) {
  return useQuery({
    queryKey: claimKeys.messages(claimId),
    queryFn: () => listMessages(claimId),
    refetchInterval: 15_000,
  });
}

/**
 * Tin hiện ngay khi bấm gửi (id âm, "Đang gửi…"), rồi thay bằng tin server trả về; không tải lại cả danh sách
 * vì mỗi lượt gọi server tốn vài truy vấn CSDL ở xa. Gửi lỗi thì gỡ tin tạm.
 */
export function useSendMessage(claimId: string) {
  const key = claimKeys.messages(claimId);
  return useMutation({
    mutationFn: (body: string) => sendMessage(claimId, body),
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: key }); // lượt tải đang chạy về sau sẽ xóa mất tin tạm
      const temp: ChatMessage = {
        id: -Date.now(),
        mine: true,
        body,
        createdAt: new Date().toISOString(),
      };
      queryClient.setQueryData<ChatMessage[]>(key, (old) => [...(old ?? []), temp]);
      return { tempId: temp.id };
    },
    onSuccess: (sent, _body, ctx) =>
      queryClient.setQueryData<ChatMessage[]>(key, (old) => withSent(old, ctx.tempId, sent)),
    onError: (_e, _body, ctx) => {
      if (ctx)
        queryClient.setQueryData<ChatMessage[]>(key, (old) =>
          old?.filter((m) => m.id !== ctx.tempId),
        );
    },
  });
}
