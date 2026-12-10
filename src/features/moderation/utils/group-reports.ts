import type { ItemStatus, ItemType } from '@/types/api';

import type { Report } from '../api/moderation-api';

/** Mọi báo cáo đang mở của một tin, để admin xử lý một lần thay vì từng thẻ trùng nhau. */
export type ItemReportGroup = {
  itemId: string;
  itemStatus: ItemStatus | null;
  itemType: ItemType | null;
  itemCategory: string | null;
  itemDescription: string | null;
  authorId: string | null;
  authorName: string | null;
  /** Từ cũ đến mới. */
  reports: Report[];
};

const byTime = (a: Report, b: Report) => Date.parse(a.createdAt) - Date.parse(b.createdAt);

/** Tin đang bị ẩn lên đầu (người đăng đang chờ), rồi tin nhiều báo cáo hơn, rồi tin bị báo sớm hơn. */
export function groupItemReports(reports: Report[]): ItemReportGroup[] {
  const groups = new Map<string, ItemReportGroup>();
  for (const r of [...reports].sort(byTime)) {
    if (!r.itemId) continue;
    const g = groups.get(r.itemId);
    if (g) g.reports.push(r);
    else
      groups.set(r.itemId, {
        itemId: r.itemId,
        itemStatus: r.itemStatus,
        itemType: r.itemType,
        itemCategory: r.itemCategory,
        itemDescription: r.itemDescription,
        authorId: r.authorId,
        authorName: r.authorName,
        reports: [r],
      });
  }
  const hidden = (g: ItemReportGroup) => (g.itemStatus === 'under_review' ? 0 : 1);
  return [...groups.values()].sort(
    (a, b) =>
      hidden(a) - hidden(b) ||
      b.reports.length - a.reports.length ||
      byTime(a.reports[0], b.reports[0]),
  );
}

/** Báo cáo claim: tranh chấp (claim đang kẹt) lên đầu, rồi cũ trước. */
export function claimReports(reports: Report[]): Report[] {
  const disputed = (r: Report) => (r.claimStatus === 'disputed' ? 0 : 1);
  return reports.filter((r) => r.claimId).sort((a, b) => disputed(a) - disputed(b) || byTime(a, b));
}
