import { api } from '@/lib/api-client';
import type { Claim, ClaimStatus, ItemStatus, ItemType, UserPublic } from '@/types/api';

/** Một dòng hàng chờ admin (`GET /admin/reports`): báo cáo tin hoặc báo cáo claim (hủy có vi phạm, tranh chấp). */
export type Report = {
  id: string;
  itemId: string | null;
  itemStatus: ItemStatus | null;
  itemType: ItemType | null;
  itemCategory: string | null;
  itemDescription: string | null;
  authorId: string | null;
  authorName: string | null;
  claimId: string | null;
  claimStatus: ClaimStatus | null;
  claimantId: string | null;
  claimantName: string | null;
  finderId: string | null;
  finderName: string | null;
  reporterId: string;
  reason: string;
  status: 'open' | 'valid' | 'invalid';
  createdAt: string;
};

export const reportItem = (itemId: string, reason: string) =>
  api<void>(`/items/${itemId}/reports`, { method: 'POST', body: { reason } });

export const listReports = () => api<Report[]>('/admin/reports?status=open');

export const listLockedUsers = () => api<UserPublic[]>('/admin/users/locked');

/**
 * `restore`: báo cáo sai. Tin đang ẩn thì hiện lại; tin chưa bị ẩn chỉ rời hàng chờ.
 * `dismiss-claim`: đóng báo cáo claim không phải tranh chấp (hủy có đánh dấu vi phạm).
 */
export type AdminCommand =
  | { kind: 'restore'; itemId: string }
  | { kind: 'remove'; itemId: string }
  | { kind: 'resolve'; claimId: string; faultUserId: string | null }
  | { kind: 'dismiss-claim'; claimId: string }
  | { kind: 'lock' | 'unlock'; userId: string };

export function runAdminCommand(cmd: AdminCommand): Promise<unknown> {
  switch (cmd.kind) {
    case 'restore':
    case 'remove':
      return api<void>(`/admin/items/${cmd.itemId}/${cmd.kind}`, { method: 'POST' });
    case 'resolve':
      return api<Claim>(`/admin/claims/${cmd.claimId}/resolve`, {
        method: 'POST',
        body: { faultUserId: cmd.faultUserId },
      });
    case 'dismiss-claim':
      return api<void>(`/admin/claims/${cmd.claimId}/dismiss`, { method: 'POST' });
    case 'lock':
    case 'unlock':
      return api<void>(`/admin/users/${cmd.userId}/${cmd.kind}`, { method: 'POST' });
  }
}
