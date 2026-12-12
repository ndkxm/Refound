import { useLanguageStore } from '@/stores/language-store';

import { en } from './en';
import { enServer } from './en-server';

/** Câu tiếng Việt đã có bản dịch. Khai báo hằng số ngoài component bằng kiểu này rồi gọi `t` lúc hiển thị. */
export type Msg = keyof typeof en;

type Arg = string | number;

const fill = (text: string, args: readonly Arg[]) =>
  text.replace(/\{(\d)\}/g, (whole, i: string) => String(args[Number(i)] ?? whole));

export const isEnglish = () => useLanguageStore.getState().language === 'en';

/**
 * Chữ của app theo ngôn ngữ đang chọn. Khóa là chính câu tiếng Việt, `{0}`, `{1}`… là chỗ điền `args`; câu chưa có
 * trong `en.ts` thì TypeScript báo lỗi. Đổi ngôn ngữ thì `_layout.tsx` gắn lại cả cây màn hình, nên không cần hook.
 * Đừng gọi ở cấp module: lúc đó chưa đọc xong ngôn ngữ đã lưu.
 */
export function t(vi: Msg, ...args: Arg[]): string {
  return fill(isEnglish() ? en[vi] : vi, args);
}

/** Mẫu có chỗ trống, ví dụ "Tối đa {0} ảnh" → /^Tối đa (\d+) ảnh$/. Server chỉ điền số vào các câu này. */
const patterns = Object.entries(enServer)
  .filter(([vi]) => vi.includes('{0}'))
  .map(([vi, text]) => ({
    regex: new RegExp(`^${vi.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d\}/g, '(\\d+)')}$`),
    text,
  }));

/** Chữ hệ thống điền thay người dùng: tên mặc định ở server, câu hỏi và đáp án gợi ý của tin giấy tờ. */
const defaults = new Map<string, string>(
  (['Họ tên đầy đủ và 4 số cuối trên thẻ là gì?', 'Đối chiếu với thẻ tôi đang giữ'] as const)
    .map((vi): [string, string] => [vi, en[vi]])
    .concat([
      ['Người dùng', 'User'],
      ['Người dùng đã xóa', 'Deleted user'],
    ]),
);

const exact = new Map<string, string>([...Object.entries(en), ...Object.entries(enServer)]);

/**
 * Dịch câu chỉ biết lúc chạy: chữ server trả về (lỗi, thông báo, lý do khớp, danh mục) và lỗi của zod.
 * Không có bản dịch thì giữ nguyên tiếng Việt.
 */
export function tr(text: string): string {
  if (!isEnglish()) return text;
  const found = exact.get(text);
  if (found !== undefined) return found;
  for (const { regex, text: to } of patterns) {
    const m = regex.exec(text);
    if (m) return fill(to, m.slice(1));
  }
  return text;
}

/**
 * Tên, câu hỏi, đáp án do người dùng viết: chỉ dịch khi còn nguyên câu mặc định. Không dùng `tr` ở đây, vì người tên
 * "Sáng" sẽ thành "Light" và đáp án "Ví" thành "Wallet".
 */
export const trUserText = (text: string) => (isEnglish() && defaults.get(text)) || text;
