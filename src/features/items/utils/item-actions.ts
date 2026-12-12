import type { Msg } from '@/i18n';
import type { ItemStatus, ItemType } from '@/types/api';

export type ItemAction = 'edit' | 'close' | 'markFound' | 'renew' | 'delete';

/**
 * Thao tác chủ tin làm được ở trạng thái hiện tại, chép từ `ItemStateMachine` ở server (05 §5.1) để ẩn nút
 * không hợp lệ. Server vẫn là chốt chặn: trạng thái đổi giữa chừng thì trả 409 `INVALID_STATE`.
 */
export function ownerActions(type: ItemType, status: ItemStatus): ItemAction[] {
  const actions: ItemAction[] = [];
  if (status === 'open') actions.push('edit');
  if (status === 'open' && type === 'lost') actions.push('markFound');
  if (status === 'expired') actions.push('renew');
  if (status === 'open') actions.push('close');
  // I13: tin đang bàn giao (`claimed`) hoặc chờ admin (`under_review`) không xóa được.
  if (status !== 'claimed' && status !== 'under_review') actions.push('delete');
  return actions;
}

/** Lý do đóng tin chọn sẵn (server nhận 1–200 ký tự). Gửi câu tiếng Việt, nhãn trên nút thì dịch. */
export const CLOSE_REASONS: Record<ItemType, Msg[]> = {
  found: [
    'Đã trả đồ cho chủ bên ngoài ứng dụng',
    'Đã gửi đồ cho bảo vệ hoặc phòng quản lý',
    'Đăng nhầm',
  ],
  lost: ['Không cần tìm nữa', 'Đăng nhầm'],
};
