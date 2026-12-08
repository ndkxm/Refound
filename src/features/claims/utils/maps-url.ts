import type { GeoPoint } from '@/types/api';

/** Link mở Google Maps (app nếu có, không thì trình duyệt) có ghim tại điểm. */
export const mapsUrl = ({ lat, lng }: GeoPoint) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
