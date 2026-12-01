import { useQuery } from '@tanstack/react-query';

import { getClaim } from '../api/claims-api';

/** Khóa nằm dưới `['claims', id]` để sự kiện WebSocket tải lại đúng chỗ (`src/lib/ws-events.ts`). */
export const claimKeys = {
  all: ['claims'] as const,
  detail: (id: string) => ['claims', id] as const,
  messages: (id: string) => ['claims', id, 'messages'] as const,
};

export function useClaim(id: string) {
  return useQuery({ queryKey: claimKeys.detail(id), queryFn: () => getClaim(id) });
}
