import { useMutation, useQuery } from '@tanstack/react-query';

import { queryClient } from '@/lib/query-client';

import { dismissMatch, listMatches, reportFound } from '../api/matches-api';

const matchKey = (itemId: string) => ['matches', itemId] as const;

/** Món có thể khớp với tin của mình (FR-MATCH-03); server chấm nền nên chỉ cần đọc. */
export function useMatches(itemId: string) {
  return useQuery({ queryKey: matchKey(itemId), queryFn: () => listMatches(itemId) });
}

export function useDismissMatch(itemId: string) {
  return useMutation({
    mutationFn: dismissMatch,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: matchKey(itemId) }),
  });
}

export function useReportFound(lostItemId: string) {
  return useMutation({
    mutationFn: (foundItemId: string) => reportFound(lostItemId, foundItemId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: matchKey(lostItemId) }),
  });
}
