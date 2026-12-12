import { isEnglish, t } from '@/i18n';
import type { GeoPoint } from '@/types/api';

const EARTH_RADIUS_M = 6_371_000;

/** "120 m", "1,2 km", "12 km". Dưới 1 km làm tròn tới 10 m (vị trí công khai đã sai số ~100 m). */
export function formatDistance(meters: number): string {
  if (meters < 10) return t('dưới 10 m');
  const rounded10 = Math.round(meters / 10) * 10;
  if (rounded10 < 1000) return `${rounded10} m`;
  if (meters < 10_000) {
    const km = Math.round(meters / 100) / 10;
    return `${isEnglish() ? km : String(km).replace('.', ',')} km`;
  }
  return `${Math.round(meters / 1000)} km`;
}

/** Khoảng cách theo đường tròn lớn (haversine), đủ chính xác trong phạm vi vài km. */
export function distanceMeters(a: GeoPoint, b: GeoPoint): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}
