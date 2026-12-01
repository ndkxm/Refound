import { toVnIso } from '@/lib/format-time';
import type { ItemType } from '@/types/api';

const HOUR = 3_600_000;

/** Khoảng thời gian lọc ở "Khám phá", tính theo lúc nhặt được / làm mất (`happened_at`). */
export const PERIODS = [
  { key: 'any', label: 'Mọi lúc', ms: 0 },
  { key: '24h', label: '24 giờ qua', ms: 24 * HOUR },
  { key: '7d', label: '7 ngày qua', ms: 7 * 24 * HOUR },
  { key: '30d', label: '30 ngày qua', ms: 30 * 24 * HOUR },
] as const;

export type Period = (typeof PERIODS)[number]['key'];

/** Bộ lọc FR-ITEM-03: loại tin, danh mục, thời gian. */
export type ExploreFilter = { type?: ItemType; category?: string; period: Period };

export const NO_FILTER: ExploreFilter = { period: 'any' };

/**
 * Tham số `from` của `GET /items` (giờ Việt Nam, có múi giờ). Tính lúc gọi chứ không lúc chọn, nên khóa cache
 * giữ mã khoảng (`24h`) thay vì mốc giờ cụ thể.
 */
export function periodFrom(period: Period, now: Date = new Date()): string | undefined {
  const p = PERIODS.find((x) => x.key === period);
  return p && p.ms > 0 ? toVnIso(new Date(now.getTime() - p.ms)) : undefined;
}

/** Phần khóa cache của bộ lọc. */
export const filterKey = (f: ExploreFilter) =>
  [f.type ?? 'all', f.category ?? 'all', f.period] as const;

/** Có lọc gì ngoài loại tin không (loại tin đã có thanh riêng). */
export const hasExtraFilter = (f: ExploreFilter) => !!f.category || f.period !== 'any';
