import type { Msg } from '@/i18n';
import type { Claim, ClaimStatus } from '@/types/api';

export type ClaimAction =
  | 'accept'
  | 'reject'
  | 'withdraw'
  | 'chat'
  | 'showCode'
  | 'scan'
  | 'manualComplete'
  | 'cancel'
  | 'dispute';

/**
 * Nút được hiện theo vai trò và trạng thái: bản sao **chỉ để hiển thị** của bảng 05 §5.2, server vẫn kiểm lại mọi
 * thao tác. Admin (`role` null) chỉ xem.
 */
export function claimActions(role: Claim['role'], status: ClaimStatus): ClaimAction[] {
  if (role === null) return [];
  switch (status) {
    case 'submitted':
      return role === 'finder' ? ['accept', 'reject'] : ['withdraw'];
    case 'accepted':
      return role === 'finder'
        ? ['chat', 'showCode', 'manualComplete', 'cancel', 'dispute']
        : ['chat', 'scan', 'cancel', 'dispute'];
    case 'completed':
    case 'cancelled':
    case 'disputed':
      return ['chat']; // đọc lại tin nhắn cũ
    case 'rejected':
      return [];
  }
}

export const claimStatusLabel: Record<ClaimStatus, Msg> = {
  submitted: 'Chờ người nhặt trả lời',
  accepted: 'Đã chấp nhận, đang hẹn trả',
  rejected: 'Không được chấp nhận',
  cancelled: 'Đã hủy',
  completed: 'Đã trả xong',
  disputed: 'Đang chờ quản trị viên xem xét',
};
