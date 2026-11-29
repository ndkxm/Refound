import type { GeoPoint } from '@/types/api';

/**
 * Kiểu bản đồ vector của OpenFreeMap (dữ liệu OpenStreetMap, miễn phí, không cần khóa).
 * shortcut: dùng máy chủ công cộng không cam kết SLA; nếu chậm hoặc ngừng thì đổi URL kiểu khác ở đây.
 */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

/** Khi chưa có vị trí người dùng: khu ĐHQG TP.HCM (toạ độ ví dụ của thiết kế 02 §2.3). */
export const DEFAULT_CENTER: GeoPoint = { lat: 10.8703, lng: 106.8031 };
export const DEFAULT_ZOOM = 15;

export const toLngLat = (p: GeoPoint): [number, number] => [p.lng, p.lat];
