import { ownerActions } from './item-actions';

// Đáp án tính tay từ bảng 05 §5.1 (ItemStateMachine): EDIT, CLOSE chỉ từ open; MARK_FOUND chỉ tin lost open;
// RENEW chỉ từ expired; DELETE từ open, closed, expired, returned.
describe('ownerActions', () => {
  it.each([
    ['found', 'open', ['edit', 'close', 'delete']],
    ['lost', 'open', ['edit', 'markFound', 'close', 'delete']],
    ['found', 'claimed', []],
    ['lost', 'expired', ['renew', 'delete']],
    ['found', 'expired', ['renew', 'delete']],
    ['found', 'returned', ['delete']],
    ['lost', 'closed', ['delete']],
    ['lost', 'under_review', []],
  ] as const)('tin %s ở trạng thái %s', (type, status, expected) => {
    expect(ownerActions(type, status)).toEqual(expected);
  });
});
