import { z } from 'zod';

import { t } from '@/i18n';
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
  /** Tin nhặt được giấy tờ: hiện ảnh đã vẽ che thay vì ẩn ảnh (13.2). */
  publicImages: boolean;
  /** Đã tick "Tôi đã tô kín họ tên, số thẻ và khuôn mặt". */
  coverConfirmed: boolean;
  /** Họ tên trên giấy tờ và 4 ký tự cuối (13.4), chỉ với danh mục nhạy cảm; không lưu vào nháp. */
  idName: string;
  idSuffix: string;
};

export const MAX_PHOTOS = 4;

/** Câu hỏi kín điền sẵn cho tin nhặt được giấy tờ (13.4): người nhặt so câu trả lời với thẻ đang giữ. */
export const ID_QUESTION = 'Họ tên đầy đủ và 4 số cuối trên thẻ là gì?';
export const ID_ANSWER = 'Đối chiếu với thẻ tôi đang giữ';

/** Nhãn ô thứ hai theo danh mục (13.4). */
export function suffixLabel(category: string) {
  if (category === 'student_card') return t('4 ký tự cuối MSSV');
  if (category === 'bank_card') return t('4 số cuối số thẻ');
  return t('4 số cuối CCCD / hộ chiếu');
}

/** Ví, balo nhặt được: ảnh hiện công khai nên nhắc đừng chụp giấy tờ bên trong (13.8). */
export const isWalletOrBag = (category: string) => category === 'wallet' || category === 'bag';

// Như ItemRules.Identity ở server: họ tên ≤ 100 ký tự và có chữ cái; ô số ≤ 40 ký tự, ít nhất 4 chữ cái
// không dấu hoặc chữ số (server chỉ giữ A–Z, 0–9).
const MAX_ID_NAME = 100;
const MAX_ID_SUFFIX = 40;

/** Lỗi của hai ô nhận diện (ô trống thì bỏ qua: cả hai không bắt buộc). */
export function identityErrors(name: string, suffix: string) {
  const out: { field: 'idName' | 'idSuffix'; message: string }[] = [];
  const n = name.trim();
  if (n && (len(n) > MAX_ID_NAME || !/[A-Za-zÀ-ỹ]/.test(n)))
    out.push({ field: 'idName', message: t('Họ tên tối đa 100 ký tự, có chữ cái') });
  const x = suffix.trim();
  if (x && (len(x) > MAX_ID_SUFFIX || x.replace(/[^A-Za-z0-9]/g, '').length < 4))
    out.push({ field: 'idSuffix', message: t('Nhập ít nhất 4 chữ cái không dấu hoặc chữ số') });
  return out;
}

/** Phần `identity` gửi server, hoặc undefined nếu cả hai ô trống. */
function identityPayload(name: string, suffix: string) {
  const fullName = name.trim() || null;
  const tail = suffix.trim() || null;
  return fullName || tail ? { fullName, suffix: tail } : undefined;
}
export const RADIUS_OPTIONS = [50, 100, 300, 500, 1000, 2000] as const;
// Như ItemRules ở server: đồng hồ máy người dùng có thể nhanh vài phút.
const CLOCK_SKEW_MS = 10 * 60_000;

// Server đếm độ dài theo code point (char_length), không theo UTF-16 như String.length.
const len = (s: string) => [...s.trim()].length;

/**
 * Luật form đăng tin, khớp ItemRules ở server (I1, BR-08, BR-13, ADR-14) để báo lỗi ngay cạnh ô
 * trước khi gửi. Server vẫn kiểm lại.
 */
export const itemFormSchema = (now: Date = new Date(), coveredPhotos = 0) =>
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
      publicImages: z.boolean(),
      coverConfirmed: z.boolean(),
      idName: z.string(),
      idSuffix: z.string(),
    })
    .superRefine((v, ctx) => {
      const issue = (path: keyof ItemFormValues, message: string) =>
        ctx.addIssue({ code: 'custom', path: [path], message });

      if (v.photos.length > MAX_PHOTOS) issue('photos', t('Tối đa {0} ảnh', MAX_PHOTOS));
      if (!v.category) issue('category', t('Chọn loại đồ'));
      const d = len(v.description);
      if (d < 5 || d > 1000) issue('description', t('Mô tả dài 5–1000 ký tự'));
      if (new Date(v.happenedAt).getTime() > now.getTime() + CLOCK_SKEW_MS)
        issue('happenedAt', t('Thời điểm không được ở tương lai'));
      if (!v.location) issue('location', t('Chọn vị trí trên bản đồ'));

      if (v.type === 'found') {
        if (v.photos.length < 1) issue('photos', t('Thêm ít nhất 1 ảnh đồ vật'));
        const q = len(v.question);
        if (q < 5 || q > 200) issue('question', t('Câu hỏi xác minh dài 5–200 ký tự'));
        const a = len(v.answer);
        if (a < 1 || a > 200) issue('answer', t('Đáp án dài 1–200 ký tự'));
        if (v.sensitive && v.publicImages) {
          if (coveredPhotos < v.photos.length)
            issue('photos', t('Vẽ che cho từng ảnh trước khi đăng'));
          if (!v.coverConfirmed)
            issue('coverConfirmed', t('Xác nhận bạn đã tô kín thông tin trên ảnh'));
        }
      } else {
        if (v.radiusM === null || v.radiusM < 50 || v.radiusM > 2000)
          issue('radiusM', t('Bán kính khu vực mất phải từ 50 đến 2000 m'));
        if (v.sensitive && v.photos.length > 0)
          issue('photos', t('Tin mất giấy tờ, thẻ không được kèm ảnh'));
      }
      if (v.sensitive)
        for (const e of identityErrors(v.idName, v.idSuffix)) issue(e.field, e.message);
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
  const identity = v.sensitive ? identityPayload(v.idName, v.idSuffix) : undefined;
  const extra = {
    ...(identity ? { identity } : {}),
    ...(v.type === 'found' && v.sensitive && v.publicImages ? { publicImages: true } : {}),
  };
  return v.type === 'found'
    ? { ...base, question: v.question.trim(), answer: v.answer.trim(), ...extra }
    : { ...base, radiusM: v.radiusM, ...extra };
}

/** Các ô sửa được ở màn sửa tin (`PATCH /items/{id}`). Ảnh, vị trí, thời điểm chưa sửa được ở app. */
export type EditFormValues = {
  category: string;
  description: string;
  radiusM: number | null;
  question: string;
  answer: string;
  /** Nhập lại họ tên / 4 ký tự cuối để thay toàn bộ (server không trả chữ cũ). */
  idName: string;
  idSuffix: string;
  /** Bấm "Xóa thông tin nhận diện". */
  clearIdentity: boolean;
  /** Chỉ tắt được (13.2). */
  publicImages: boolean;
};

/** Luật màn sửa tin: như `itemFormSchema` nhưng chỉ cho các ô ở `EditFormValues`. */
export const editFormSchema = (type: ItemType, sensitive = false) =>
  z
    .object({
      category: z.string(),
      description: z.string(),
      radiusM: z.number().nullable(),
      question: z.string(),
      answer: z.string(),
      idName: z.string(),
      idSuffix: z.string(),
      clearIdentity: z.boolean(),
      publicImages: z.boolean(),
    })
    .superRefine((v, ctx) => {
      const issue = (path: keyof EditFormValues, message: string) =>
        ctx.addIssue({ code: 'custom', path: [path], message });

      if (!v.category) issue('category', t('Chọn loại đồ'));
      const d = len(v.description);
      if (d < 5 || d > 1000) issue('description', t('Mô tả dài 5–1000 ký tự'));
      if (type === 'found') {
        const q = len(v.question);
        if (q < 5 || q > 200) issue('question', t('Câu hỏi xác minh dài 5–200 ký tự'));
        const a = len(v.answer);
        if (a < 1 || a > 200) issue('answer', t('Đáp án dài 1–200 ký tự'));
      } else if (v.radiusM === null || v.radiusM < 50 || v.radiusM > 2000) {
        issue('radiusM', t('Bán kính khu vực mất phải từ 50 đến 2000 m'));
      }
      if (sensitive && !v.clearIdentity)
        for (const e of identityErrors(v.idName, v.idSuffix)) issue(e.field, e.message);
    });

/** Thân `PATCH /items/{id}`: chỉ gửi ô đã đổi so với `before` (server giữ nguyên ô không gửi). */
export function toEditPayload(
  type: ItemType,
  before: EditFormValues,
  after: EditFormValues,
  sensitive = false,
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
  // 13.5: identity thay toàn bộ, cả hai ô null là xóa; đổi sang danh mục thường thì server tự bỏ.
  if (sensitive) {
    const identity = after.clearIdentity
      ? { fullName: null, suffix: null }
      : identityPayload(after.idName, after.idSuffix);
    if (identity) out.identity = identity;
  }
  if (before.publicImages && !after.publicImages) out.publicImages = false;
  return out;
}
