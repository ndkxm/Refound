/** Mốc thời gian chọn nhanh khi đăng tin (không cần lịch chọn ngày giờ). */
export const TIME_PRESETS = [
  { key: 'now', label: 'Vừa xong', agoMs: 0 },
  { key: '30m', label: '30 phút trước', agoMs: 30 * 60_000 },
  { key: '2h', label: '2 giờ trước', agoMs: 2 * 3_600_000 },
  { key: '6h', label: '6 giờ trước', agoMs: 6 * 3_600_000 },
  { key: '1d', label: 'Hôm qua', agoMs: 24 * 3_600_000 },
] as const;

export type TimePresetKey = (typeof TIME_PRESETS)[number]['key'];

/** Thời điểm ISO của một mốc, tính từ `now`. */
export function presetTime(key: TimePresetKey, now: Date = new Date()): string {
  const preset = TIME_PRESETS.find((p) => p.key === key) ?? TIME_PRESETS[0];
  return new Date(now.getTime() - preset.agoMs).toISOString();
}
