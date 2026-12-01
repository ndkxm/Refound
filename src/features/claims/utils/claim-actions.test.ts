import { claimActions } from './claim-actions';

describe('claimActions (bảng 05 §5.2)', () => {
  it('claim chờ: người nhặt chấp nhận / từ chối, người gửi chỉ rút được', () => {
    expect(claimActions('finder', 'submitted')).toEqual(['accept', 'reject']);
    expect(claimActions('claimant', 'submitted')).toEqual(['withdraw']);
  });

  it('đã chấp nhận: người nhặt hiện mã QR, chủ quét; cả hai chat, hủy, tranh chấp', () => {
    expect(claimActions('finder', 'accepted')).toEqual([
      'chat',
      'showCode',
      'manualComplete',
      'cancel',
      'dispute',
    ]);
    expect(claimActions('claimant', 'accepted')).toEqual(['chat', 'scan', 'cancel', 'dispute']);
    expect(claimActions('claimant', 'accepted')).not.toContain('showCode'); // X13: chỉ chủ quét
    expect(claimActions('finder', 'accepted')).not.toContain('scan');
  });

  it('đã kết thúc: chỉ đọc lại chat; bị từ chối thì không có chat', () => {
    for (const s of ['completed', 'cancelled', 'disputed'] as const) {
      expect(claimActions('finder', s)).toEqual(['chat']);
      expect(claimActions('claimant', s)).toEqual(['chat']);
    }
    expect(claimActions('claimant', 'rejected')).toEqual([]);
  });

  it('admin chỉ xem', () => {
    expect(claimActions(null, 'submitted')).toEqual([]);
    expect(claimActions(null, 'accepted')).toEqual([]);
  });
});
