import { api } from '@/lib/api-client';
import type { Claim, ClaimStatus, ItemStatus } from '@/types/api';

/** Một dòng hàng chờ admin (`GET /admin/reports`): báo cáo tin hoặc báo cáo claim (hủy có vi phạm, tranh chấp). */
export type Report = {
  id: string;
  itemId: string | null;
  itemStatus: ItemStatus | null;
  authorId: string | null;
  claimId: string | null;
  claimStatus: ClaimStatus | null;
  claimantId: string | null;
  finderId: string | null;
  reporterId: string;
  reason: string;
  status: 'open' | 'valid' | 'invalid';
  createdAt: string;
};

export const reportItem = (itemId: string, reason: string) =>
  api<void>(`/items/${itemId}/reports`, { method: 'POST', body: { reason } });

export const listReports = () => api<Report[]>('/admin/reports?status=open');

export type AdminCommand =
  | { kind: 'restore'; itemId: string }
  | { kind: 'remove'; itemId: string }
  | { kind: 'resolve'; claimId: string; faultUserId: string | null }
  | { kind: 'lock'; userId: string };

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
    case 'lock':
      return api<void>(`/admin/users/${cmd.userId}/lock`, { method: 'POST' });
  }
}
