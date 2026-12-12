import { t } from '@/i18n';
import type { HeatCell } from '@/types/api';

/** Ô có từ ngần này tin trở lên thì đậm nhất trên bản đồ nhiệt (server chỉ trả ô có từ 3 tin). */
export const HEAT_FULL_COUNT = 10;

/**
 * Ô bản đồ nhiệt thành GeoJSON cho lớp heatmap của MapLibre. `weight` từ 0,3 (3 tin) tới 1 (từ `HEAT_FULL_COUNT`
 * tin), để ô ít tin vẫn thấy được mà ô đông vẫn nổi hơn.
 */
export function heatFeatures(cells: HeatCell[]): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: cells.map((c) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [c.lng, c.lat] },
      properties: { weight: Math.min(1, 0.3 + (0.7 * (c.count - 3)) / (HEAT_FULL_COUNT - 3)) },
    })),
  };
}

/** Nhãn mốc giờ: null là cả ngày, 7 là "7–8 giờ". */
export const hourLabel = (hour: number | null) =>
  hour === null ? t('Cả ngày') : t('{0}–{1} giờ', hour, hour + 1);
