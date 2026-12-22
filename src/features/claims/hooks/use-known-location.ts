import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';

import type { GeoPoint } from '@/types/api';

/**
 * Vị trí gần nhất của máy, để ghi khoảng cách trên tin vị trí. Không hỏi quyền: chưa cho phép thì null,
 * nên mở chat không bật hộp xin quyền vị trí.
 */
export function useKnownLocation(enabled: boolean): GeoPoint | null {
  const query = useQuery({
    queryKey: ['known-location'],
    queryFn: async () => {
      if (!(await Location.getForegroundPermissionsAsync()).granted) return null;
      const p = await Location.getLastKnownPositionAsync().catch(() => null);
      return p ? { lat: p.coords.latitude, lng: p.coords.longitude } : null;
    },
    enabled,
    staleTime: 60_000,
    retry: false,
    networkMode: 'always', // đọc trên máy, không cần mạng
  });
  return query.data ?? null;
}
