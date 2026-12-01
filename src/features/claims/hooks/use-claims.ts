import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';

import { itemKeys } from '@/features/items/hooks/use-items';
import { queryClient } from '@/lib/query-client';

import {
  type ClaimCommand,
  createHandoverCode,
  getClaim,
  getQuestion,
  listClaims,
  runClaimCommand,
  submitClaim,
} from '../api/claims-api';

/** Khóa nằm dưới `['claims', id]` để sự kiện WebSocket tải lại đúng chỗ (`src/lib/ws-events.ts`). */
export const claimKeys = {
  all: ['claims'] as const,
  list: (role: 'claimant' | 'finder') => ['claims', 'list', role] as const,
  detail: (id: string) => ['claims', id] as const,
  messages: (id: string) => ['claims', id, 'messages'] as const,
};

export function useClaim(id: string) {
  return useQuery({ queryKey: claimKeys.detail(id), queryFn: () => getClaim(id) });
}

export function useClaimList(role: 'claimant' | 'finder') {
  return useInfiniteQuery({
    queryKey: claimKeys.list(role),
    queryFn: ({ pageParam }) => listClaims(role, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useQuestion(itemId: string) {
  return useQuery({ queryKey: ['items', 'question', itemId], queryFn: () => getQuestion(itemId) });
}

/** Claim đổi thì tin cũng có thể đổi (I3–I5): tải lại cả hai. */
const refresh = () => {
  void queryClient.invalidateQueries({ queryKey: claimKeys.all });
  void queryClient.invalidateQueries({ queryKey: itemKeys.all });
};

export function useSubmitClaim(itemId: string) {
  return useMutation({
    mutationFn: ({ answer, lostItemId }: { answer: string; lostItemId?: string }) =>
      submitClaim(itemId, answer, lostItemId),
    onSuccess: refresh,
  });
}

export function useClaimCommand(id: string) {
  return useMutation({
    mutationFn: (cmd: ClaimCommand) => runClaimCommand(id, cmd),
    onSuccess: refresh,
  });
}

export function useHandoverCode(id: string) {
  return useMutation({ mutationFn: () => createHandoverCode(id) });
}
