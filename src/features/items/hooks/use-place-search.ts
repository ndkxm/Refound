import { useQuery } from '@tanstack/react-query';
import { Location } from 'expo-location/next';

import { isEnglish } from '@/i18n';

/** Dịch vụ địa chỉ không ưu tiên chỗ gần: "Đại học Bách khoa" chỉ ra Hà Nội, thêm thành phố mới ra TP.HCM. */
const CITY = 'TP.HCM';

/**
 * Tìm địa chỉ bằng dịch vụ có sẵn của điện thoại, cả nguyên văn lẫn kèm thành phố. Một câu lỗi thì dùng câu kia;
 * không có gì để hiện mà có câu lỗi thì ném lỗi, để không báo nhầm là không tìm thấy.
 */
export async function findPlaces(text: string) {
  const locale = isEnglish() ? 'en' : 'vi';
  const results = await Promise.allSettled(
    [text, `${text}, ${CITY}`].map((q) => Location.geocode(q, { locale })),
  );
  const found = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  const failed = results.find((r) => r.status === 'rejected');
  if (found.length === 0 && failed) throw failed.reason;
  return found;
}

/** `text` null là chưa tìm. Lần gọi đầu của dịch vụ hay quá giờ nên thử lại một lần; mất mạng thì báo lỗi ngay. */
export function usePlaceSearch(text: string | null) {
  return useQuery({
    queryKey: ['place-search', text, isEnglish()],
    queryFn: () => findPlaces(text ?? ''),
    enabled: text !== null,
    retry: 1,
    networkMode: 'always',
  });
}
