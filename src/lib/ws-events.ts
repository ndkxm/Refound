/** Sự kiện server gửi ở `/user/queue/events` (06 §6.3): chỉ là tín hiệu, dữ liệu tải lại qua REST. */
export type LiveEvent =
  | { type: 'notification.created'; notificationId: number }
  | { type: 'claim.updated'; claimId: string; status: string }
  | { type: 'message.created'; claimId?: string; scanId?: number; messageId: number };

/** `https://x` → `wss://x/ws`. */
export function wsUrl(apiUrl: string) {
  return `${apiUrl.replace(/^http/, 'ws').replace(/\/$/, '')}/ws`;
}

/** Khóa TanStack Query cần tải lại khi nhận một sự kiện; sự kiện lạ thì bỏ qua. */
export function keysFor(event: { type: string; claimId?: string; scanId?: number }): string[][] {
  switch (event.type) {
    case 'notification.created':
      return [['notifications']];
    case 'claim.updated':
      return [['claims'], ['chats']];
    case 'message.created':
      if (event.claimId) return [['claims', event.claimId], ['chats']];
      return event.scanId ? [['tags', 'scans', String(event.scanId)], ['chats']] : [];
    default:
      return [];
  }
}
