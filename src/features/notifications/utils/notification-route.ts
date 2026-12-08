/** `payload` của thông báo (server: `{screen, id}`), cũng là `data` của push Expo (thêm `notificationId`). */
export type NotificationTarget = { screen?: unknown; id?: unknown };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Loại đối chiếu mở thẳng danh sách "Món có thể khớp" của tin (mất hoặc nhặt) thay vì chi tiết tin. */
const OPEN_MATCHES = new Set(['match_found', 'match_found_finder', 'found_reported']);

/**
 * Màn app mở khi chạm thông báo (FR-NOTI-01). Dữ liệu từ push nằm ngoài tầm kiểm soát của app nên kiểm kỹ: thiếu hay
 * sai thì trả null (mở hộp thư thay vì điều hướng tới đường dẫn lạ).
 */
export function notificationRoute(
  type: string | undefined,
  target: NotificationTarget,
): string | null {
  // Chat của lượt quét nhãn dùng id số; mọi màn khác dùng UUID.
  if (target.screen === 'tag-chat') {
    return typeof target.id === 'string' && /^\d{1,18}$/.test(target.id)
      ? `/tags/scans/${target.id}`
      : null;
  }
  const id = typeof target.id === 'string' && UUID.test(target.id) ? target.id : null;
  if (!id) return null;
  if (target.screen === 'claim') return `/claims/${id}`;
  if (target.screen === 'tag') return `/tags/${id}`;
  if (target.screen === 'item') {
    return type && OPEN_MATCHES.has(type) ? `/items/${id}/matches` : `/items/${id}`;
  }
  return null;
}
