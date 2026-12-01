import { api } from '@/lib/api-client';
import type { Match } from '@/types/api';

export function listMatches(itemId: string) {
  return api<Match[]>(`/items/${itemId}/matches`);
}

export function dismissMatch(matchId: string) {
  return api<void>(`/matches/${matchId}/dismiss`, { method: 'POST' });
}
