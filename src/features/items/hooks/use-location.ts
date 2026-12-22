import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';

import type { GeoPoint } from '@/types/api';

/** Xin quyền (nếu chưa có) rồi lấy vị trí; từ chối hoặc không lấy được thì null. */
export async function currentPosition(): Promise<GeoPoint | null> {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (!perm.granted) return null;
  const p =
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(
      () => null,
    )) ?? (await Location.getLastKnownPositionAsync().catch(() => null));
  return p ? { lat: p.coords.latitude, lng: p.coords.longitude } : null;
}

/**
 * Vị trí hiện tại, dùng chung giữa các màn qua cache của TanStack Query (1 phút).
 * Người dùng từ chối quyền thì `point` null; màn vẫn dùng được với vị trí mặc định.
 */
export function useCurrentLocation() {
  const query = useQuery({
    queryKey: ['current-location'],
    queryFn: currentPosition,
    staleTime: 60_000,
    retry: false,
    networkMode: 'always', // GPS không cần mạng; mặc định thì mất mạng là treo mãi
  });
  const locate = async () => (await query.refetch()).data ?? null;
  return { point: query.data ?? null, locate };
}
