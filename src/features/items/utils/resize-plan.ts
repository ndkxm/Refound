/** Ảnh lớn cạnh dài 1024 px, ảnh nhỏ 512 px (ADR-14). */
export const FULL_MAX = 1024;
export const THUMB_MAX = 512;

/** Kích thước sau khi thu cạnh dài về `max`, giữ tỉ lệ; ảnh đã nhỏ hơn thì giữ nguyên. */
export function resizePlan(width: number, height: number, max: number) {
  const long = Math.max(width, height);
  if (long <= max) return { width, height };
  const scale = max / long;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
