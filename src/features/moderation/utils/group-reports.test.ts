import type { Report } from '../api/moderation-api';

import { claimReports, groupItemReports } from './group-reports';

const base: Report = {
  id: '',
  itemId: null,
  itemStatus: null,
  itemType: null,
  itemCategory: null,
  itemDescription: null,
  authorId: null,
  authorName: null,
  claimId: null,
  claimStatus: null,
  claimantId: null,
  claimantName: null,
  finderId: null,
  finderName: null,
  reporterId: 'r',
  reason: 'Lý do',
  status: 'open',
  createdAt: '',
};

const onItem = (id: string, itemId: string, status: Report['itemStatus'], at: string): Report => ({
  ...base,
  id,
  itemId,
  itemStatus: status,
  itemType: 'found',
  itemCategory: 'wallet',
  authorId: 'u-' + itemId,
  authorName: 'Tác giả ' + itemId,
  createdAt: at,
});

const onClaim = (
  id: string,
  claimId: string,
  status: Report['claimStatus'],
  at: string,
): Report => ({
  ...base,
  id,
  claimId,
  claimStatus: status,
  createdAt: at,
});

// Tính tay: X có 2 báo cáo (r1 08:00, r3 10:00), Y 1 báo cáo nhưng đang ẩn, Z 2 báo cáo từ 07:00, W 2 báo cáo từ 09:00.
// Thứ tự: Y (đang ẩn lên đầu) → Z, X, W (cùng 2 báo cáo, Z cũ nhất 07:00, X 08:00, W 09:00).
const reports: Report[] = [
  onItem('r1', 'X', 'open', '2026-12-10T08:00:00+07:00'),
  onItem('r2', 'Y', 'under_review', '2026-12-10T11:00:00+07:00'),
  onItem('r3', 'X', 'open', '2026-12-10T10:00:00+07:00'),
  onItem('r4', 'Z', 'open', '2026-12-10T07:00:00+07:00'),
  onItem('r5', 'Z', 'open', '2026-12-10T12:00:00+07:00'),
  onItem('r6', 'W', 'claimed', '2026-12-10T09:00:00+07:00'),
  onItem('r7', 'W', 'claimed', '2026-12-10T09:30:00+07:00'),
  onClaim('c1', 'C', 'cancelled', '2026-12-10T06:00:00+07:00'),
  onClaim('c2', 'D', 'disputed', '2026-12-10T13:00:00+07:00'),
];

describe('groupItemReports', () => {
  it('gộp theo tin, tin đang ẩn lên đầu, rồi nhiều báo cáo hơn, rồi báo cáo đầu tiên cũ hơn', () => {
    const groups = groupItemReports(reports);
    expect(groups.map((g) => g.itemId)).toEqual(['Y', 'Z', 'X', 'W']);
  });

  it('giữ thông tin tin và báo cáo xếp từ cũ đến mới', () => {
    const x = groupItemReports(reports).find((g) => g.itemId === 'X');
    expect(x).toMatchObject({
      itemStatus: 'open',
      itemType: 'found',
      itemCategory: 'wallet',
      authorId: 'u-X',
      authorName: 'Tác giả X',
    });
    expect(x?.reports.map((r) => r.id)).toEqual(['r1', 'r3']);
  });

  it('bỏ qua báo cáo claim; rỗng thì rỗng', () => {
    expect(groupItemReports([onClaim('c', 'C', 'disputed', '2026-12-10T06:00:00+07:00')])).toEqual(
      [],
    );
    expect(groupItemReports([])).toEqual([]);
  });

  it('tin nhiều báo cáo hơn đứng trước khi cùng trạng thái', () => {
    const groups = groupItemReports([
      onItem('a', 'A', 'open', '2026-12-10T06:00:00+07:00'),
      onItem('b1', 'B', 'open', '2026-12-10T08:00:00+07:00'),
      onItem('b2', 'B', 'open', '2026-12-10T09:00:00+07:00'),
    ]);
    expect(groups.map((g) => g.itemId)).toEqual(['B', 'A']);
  });
});

describe('claimReports', () => {
  it('chỉ báo cáo claim, tranh chấp lên đầu rồi theo thời gian', () => {
    expect(claimReports(reports).map((r) => r.id)).toEqual(['c2', 'c1']);
  });
});
