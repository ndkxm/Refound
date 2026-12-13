import type { ChatMessage } from '@/types/api';

/** Tin đang gửi mang id âm (server chỉ cấp id dương), hiện ngay khi bấm gửi. */
export const isPending = (m: ChatMessage) => m.id < 0;

/**
 * Thay tin tạm `tempId` bằng tin server vừa lưu. Lần tải lại có thể đã mang tin đó về trước, nên bỏ bản trùng;
 * tin thật xếp theo id (thứ tự của server), tin còn đang gửi nằm cuối.
 */
export function withSent(
  list: ChatMessage[] | undefined,
  tempId: number,
  sent: ChatMessage,
): ChatMessage[] {
  const rest = (list ?? []).filter((m) => m.id !== tempId && m.id !== sent.id);
  const real = [...rest.filter((m) => !isPending(m)), sent].sort((a, b) => a.id - b.id);
  return [...real, ...rest.filter(isPending)];
}

/** Id tin mới nhất người kia gửi (danh sách xếp cũ trước); null nếu chưa có. */
export const latestReceivedId = (list: ChatMessage[] | undefined) =>
  list?.filter((m) => !m.mine).at(-1)?.id ?? null;

/** Khóa cache danh sách cuộc chat (tab Chat). */
export const chatListKey = ['chats'] as const;

/** Một cuộc chat: của yêu cầu nhận đồ (`claim`) hoặc của một lượt quét nhãn QR (`scan`). */
export type ChatRef = { kind: 'claim' | 'scan'; id: string };

/** Đường dẫn REST của tin nhắn trong cuộc chat. */
export const chatPath = (ref: ChatRef) =>
  ref.kind === 'claim' ? `/claims/${ref.id}/messages` : `/tags/scans/${ref.id}/messages`;

/** Khóa cache; chat claim nằm dưới `['claims', id]` để sự kiện `message.created` của claim tải lại được. */
export const chatKey = (ref: ChatRef) =>
  ref.kind === 'claim'
    ? (['claims', ref.id, 'messages'] as const)
    : (['tags', 'scans', ref.id, 'messages'] as const);
