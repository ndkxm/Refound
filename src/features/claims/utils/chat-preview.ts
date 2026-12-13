import { t, trUserText } from '@/i18n';
import type { ChatSummary } from '@/types/api';

/** Tiêu đề một cuộc chat: tên người kia hoặc tên nhãn; người quét nhãn không được biết tên nhãn (`title` null). */
export const chatTitle = (c: ChatSummary) =>
  c.title === null
    ? t('Trò chuyện về nhãn QR')
    : c.kind === 'claim'
      ? trUserText(c.title)
      : c.title;

/** Dòng tin cuối trong danh sách chat. */
export function chatPreview(c: ChatSummary) {
  if (c.lastType === null) return t('Chưa có tin nhắn');
  const text =
    c.lastType === 'image'
      ? t('[Ảnh]')
      : c.lastType === 'location'
        ? t('Vị trí đã chia sẻ')
        : (c.lastBody ?? '');
  return c.lastMine ? t('Bạn: {0}', text) : text;
}
