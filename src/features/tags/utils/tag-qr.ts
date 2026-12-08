/**
 * Nội dung QR của nhãn (FR-TAG-01). Dạng link `refound://tag/<code>` để quét bằng camera của điện thoại cũng mở thẳng
 * màn nhắn chủ đồ trong app (Expo Router: route `src/app/tag/[code].tsx`).
 */
export const tagQr = (code: string) => `refound://tag/${code}`;

const TAG_QR = /^refound:\/\/tag\/([A-Za-z0-9_-]{16})$/;
const CODE = /^[A-Za-z0-9_-]{16}$/;

/** Mã nhãn trong QR vừa quét; QR khác (link web, mã bàn giao…) thì null. */
export function parseTagQr(data: string): string | null {
  return TAG_QR.exec(data.trim())?.[1] ?? null;
}

/** Mã từ đường dẫn mở app (deep link) nằm ngoài tầm kiểm soát của app: kiểm dạng trước khi gửi lên server. */
export const isTagCode = (code: unknown): code is string =>
  typeof code === 'string' && CODE.test(code);
