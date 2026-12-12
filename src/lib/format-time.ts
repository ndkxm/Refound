import { t } from '@/i18n';

// Giờ Việt Nam cố định UTC+7 (không có giờ mùa hè), nên cộng tay thay vì dựa vào
// Intl.DateTimeFormat với timeZone (U11: Hermes trên Android chưa chắc hỗ trợ).
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const pad = (n: number) => String(n).padStart(2, '0');

/** Các trường lịch theo giờ Việt Nam (đọc bằng getUTC* sau khi đã dịch +7 giờ). */
function vnParts(date: Date) {
  const d = new Date(date.getTime() + VN_OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
    /** Số ngày kể từ 1970-01-01 theo lịch Việt Nam, để so "hôm nay", "hôm qua". */
    dayIndex: Math.floor(d.getTime() / DAY),
  };
}

/** Thời điểm gửi server: ISO-8601 có múi giờ, ví dụ `2026-11-29T14:05:00+07:00` (06 §6.1). */
export function toVnIso(date: Date): string {
  const p = vnParts(date);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}+07:00`;
}

/** "Vừa xong", "5 phút trước", "Hôm qua, 18:05", "26/11, 14:05", "31/12/2025". */
export function formatRelative(iso: string, now: Date = new Date()): string {
  const at = new Date(iso);
  const diff = now.getTime() - at.getTime();
  if (diff < MIN) return t('Vừa xong');
  if (diff < HOUR) return t('{0} phút trước', Math.floor(diff / MIN));
  if (diff < 6 * HOUR) return t('{0} giờ trước', Math.floor(diff / HOUR));

  const p = vnParts(at);
  const n = vnParts(now);
  const time = `${pad(p.hour)}:${pad(p.minute)}`;
  if (p.dayIndex === n.dayIndex) return t('Hôm nay, {0}', time);
  if (p.dayIndex === n.dayIndex - 1) return t('Hôm qua, {0}', time);
  if (p.year === n.year) return `${pad(p.day)}/${pad(p.month)}, ${time}`;
  return `${pad(p.day)}/${pad(p.month)}/${p.year}`;
}

/** "14:05, 29/11/2026" cho màn chi tiết. */
export function formatDateTime(iso: string): string {
  const p = vnParts(new Date(iso));
  return `${pad(p.hour)}:${pad(p.minute)}, ${pad(p.day)}/${pad(p.month)}/${p.year}`;
}
