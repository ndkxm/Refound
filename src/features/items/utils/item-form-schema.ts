import { z } from 'zod';

import { toVnIso } from '@/lib/format-time';
import type { GeoPoint, ItemType } from '@/types/api';

/** Ảnh vừa chụp/chọn, chưa thu nhỏ. */
export type Photo = { uri: string; width: number; height: number };

export type ItemFormValues = {
  type: ItemType;
  photos: Photo[];
  category: string;
  /** Danh mục nhạy cảm (giấy tờ, thẻ), suy ra từ `category`. */
  sensitive: boolean;
  description: string;
  /** ISO-8601. */
  happenedAt: string;
  location: GeoPoint | null;
  radiusM: number | null;
  question: string;
  answer: string;
};

export const MAX_PHOTOS = 4;
export const RADIUS_OPTIONS = [50, 100, 300, 500, 1000, 2000] as const;
// Như ItemRules ở server: đồng hồ máy người dùng có thể nhanh vài phút.
const CLOCK_SKEW_MS = 10 * 60_000;

// Server đếm độ dài theo code point (char_length), không theo UTF-16 như String.length.
const len = (s: string) => [...s.trim()].length;

/**
 * Luật form đăng tin, khớp ItemRules ở server (I1, BR-08, BR-13, ADR-14) để báo lỗi ngay cạnh ô
 * trước khi gửi. Server vẫn kiểm lại.
 */
export const itemFormSchema = (now: Date = new Date()) =>
  z
    .object({
      type: z.enum(['found', 'lost']),
      photos: z.array(z.object({ uri: z.string(), width: z.number(), height: z.number() })),
      category: z.string(),
      sensitive: z.boolean(),
      description: z.string(),
      happenedAt: z.string(),
      location: z.object({ lat: z.number(), lng: z.number() }).nullable(),
      radiusM: z.number().nullable(),
      question: z.string(),
      answer: z.string(),
    })
    .superRefine((v, ctx) => {
      const issue = (path: keyof ItemFormValues, message: string) =>
        ctx.addIssue({ code: 'custom', path: [path], message });

      if (v.photos.length > MAX_PHOTOS) issue('photos', `Tối đa ${MAX_PHOTOS} ảnh`);
      if (!v.category) issue('category', 'Chọn loại đồ');
      const d = len(v.description);
      if (d < 5 || d > 1000) issue('description', 'Mô tả dài 5–1000 ký tự');
      if (new Date(v.happenedAt).getTime() > now.getTime() + CLOCK_SKEW_MS)
        issue('happenedAt', 'Thời điểm không được ở tương lai');
      if (!v.location) issue('location', 'Chọn vị trí trên bản đồ');

      if (v.type === 'found') {
        if (v.photos.length < 1) issue('photos', 'Thêm ít nhất 1 ảnh đồ vật');
        const q = len(v.question);
        if (q < 5 || q > 200) issue('question', 'Câu hỏi xác minh dài 5–200 ký tự');
        const a = len(v.answer);
        if (a < 1 || a > 200) issue('answer', 'Đáp án dài 1–200 ký tự');
      } else {
        if (v.radiusM === null || v.radiusM < 50 || v.radiusM > 2000)
          issue('radiusM', 'Bán kính khu vực mất phải từ 50 đến 2000 m');
        if (v.sensitive && v.photos.length > 0)
          issue('photos', 'Tin mất giấy tờ, thẻ không được kèm ảnh');
      }
    });

/** Phần `data` (JSON) của `POST /items`, theo hợp đồng ở ghi chú P0-05. Gọi sau khi đã qua schema. */
export function toCreatePayload(v: ItemFormValues): Record<string, unknown> {
  const base = {
    type: v.type,
    category: v.category,
    description: v.description.trim(),
    happenedAt: toVnIso(new Date(v.happenedAt)),
    location: v.location,
  };
  return v.type === 'found'
    ? { ...base, question: v.question.trim(), answer: v.answer.trim() }
    : { ...base, radiusM: v.radiusM };
}

/** Các ô sửa được ở màn sửa tin (`PATCH /items/{id}`). Ảnh, vị trí, thời điểm chưa sửa được ở app. */
export type EditFormValues = {
  category: string;
  description: string;
  radiusM: number | null;
  question: string;
  answer: string;
};

/** Luật màn sửa tin: như `itemFormSchema` nhưng chỉ cho các ô ở `EditFormValues`. */
export const editFormSchema = (type: ItemType) =>
  z
    .object({
      category: z.string(),
      description: z.string(),
      radiusM: z.number().nullable(),
      question: z.string(),
      answer: z.string(),
    })
    .superRefine((v, ctx) => {
      const issue = (path: keyof EditFormValues, message: string) =>
        ctx.addIssue({ code: 'custom', path: [path], message });

      if (!v.category) issue('category', 'Chọn loại đồ');
      const d = len(v.description);
      if (d < 5 || d > 1000) issue('description', 'Mô tả dài 5–1000 ký tự');
      if (type === 'found') {
        const q = len(v.question);
        if (q < 5 || q > 200) issue('question', 'Câu hỏi xác minh dài 5–200 ký tự');
        const a = len(v.answer);
        if (a < 1 || a > 200) issue('answer', 'Đáp án dài 1–200 ký tự');
      } else if (v.radiusM === null || v.radiusM < 50 || v.radiusM > 2000) {
        issue('radiusM', 'Bán kính khu vực mất phải từ 50 đến 2000 m');
      }
    });

/** Thân `PATCH /items/{id}`: chỉ gửi ô đã đổi so với `before` (server giữ nguyên ô không gửi). */
export function toEditPayload(
  type: ItemType,
  before: EditFormValues,
  after: EditFormValues,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const fields: (keyof EditFormValues)[] =
    type === 'found'
      ? ['category', 'description', 'question', 'answer']
      : ['category', 'description', 'radiusM'];
  for (const f of fields) {
    const v = after[f];
    const next = typeof v === 'string' ? v.trim() : v;
    const prev = before[f];
    if (next !== (typeof prev === 'string' ? prev.trim() : prev)) out[f] = next;
  }
  return out;
}
