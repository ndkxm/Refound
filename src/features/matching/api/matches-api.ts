import { api } from '@/lib/api-client';
import type { Match } from '@/types/api';

export function listMatches(itemId: string) {
  return api<Match[]>(`/items/${itemId}/matches`);
}

export function dismissMatch(matchId: string) {
  return api<void>(`/matches/${matchId}/dismiss`, { method: 'POST' });
}

/** FR-MATCH-06: gắn tin nhặt được của mình vào tin mất của người khác. */
export function reportFound(lostItemId: string, foundItemId: string) {
  return api<{ matchId: string }>(`/items/${lostItemId}/found-reports`, {
    method: 'POST',
    body: { foundItemId },
  });
}
