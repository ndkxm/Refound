import type { GeoPoint } from '@/types/api';

const METERS_PER_DEG_LAT = 111_195; // 2π × 6 371 000 / 360

/**
 * Đa giác xấp xỉ vòng tròn bán kính `radiusM` quanh `center`, để vẽ khu vực mất đồ trên bản đồ.
 * Xấp xỉ phẳng (đủ đúng với bán kính ≤ 2 km). Toạ độ GeoJSON là [lng, lat].
 */
export function circlePolygon(center: GeoPoint, radiusM: number, steps = 48): GeoJSON.Feature {
  const dLat = radiusM / METERS_PER_DEG_LAT;
  const dLng = dLat / Math.cos((center.lat * Math.PI) / 180);
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    ring.push([center.lng + dLng * Math.sin(a), center.lat + dLat * Math.cos(a)]);
  }
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } };
}
