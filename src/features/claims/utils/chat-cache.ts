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
