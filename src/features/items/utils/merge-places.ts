import type { Address } from 'expo-location/next';

import type { GeoPoint } from '@/types/api';

import { distanceMeters } from './format-distance';

/** Một địa chỉ tìm được; `distance` là số mét tới giữa bản đồ lúc tìm. */
export type Place = GeoPoint & { address: string; distance: number };

/** Hai kết quả gần hơn mức này coi như cùng một chỗ. */
const SAME_PLACE_M = 50;

/** Kết quả của các câu tìm: bỏ dòng không có chữ địa chỉ, bỏ chỗ trùng, gần `center` xếp trước. */
export function mergePlaces(
  found: Pick<Address, 'coordinates' | 'formattedAddress'>[],
  center: GeoPoint,
): Place[] {
  const sorted = found
    .flatMap(({ coordinates: c, formattedAddress: address }) => {
      const point = { lat: c.latitude, lng: c.longitude };
      return address ? [{ ...point, address, distance: distanceMeters(center, point) }] : [];
    })
    .sort((a, b) => a.distance - b.distance);
  return sorted.reduce<Place[]>(
    (kept, p) => (kept.some((k) => distanceMeters(k, p) < SAME_PLACE_M) ? kept : [...kept, p]),
    [],
  );
}
