import { useMutation, useQuery } from '@tanstack/react-query';

import { queryClient } from '@/lib/query-client';

import { listMessages, sendMessage } from '../api/claims-api';
import { claimKeys } from './use-claims';

/** Tin nhắn tải lại khi có sự kiện WebSocket; mất kết nối thì vẫn tự tải lại mỗi 15 giây khi đang mở màn. */
export function useMessages(claimId: string) {
  return useQuery({
    queryKey: claimKeys.messages(claimId),
    queryFn: () => listMessages(claimId),
    refetchInterval: 15_000,
  });
}

export function useSendMessage(claimId: string) {
  return useMutation({
    mutationFn: (body: string) => sendMessage(claimId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: claimKeys.messages(claimId) }),
  });
}
