import { keysFor, wsUrl } from './ws-events';

describe('wsUrl', () => {
  it('đổi http(s) sang ws(s) và thêm /ws', () => {
    expect(wsUrl('https://refound.onrender.com')).toBe('wss://refound.onrender.com/ws');
    expect(wsUrl('http://192.168.1.5:8080/')).toBe('ws://192.168.1.5:8080/ws');
  });
});

describe('keysFor', () => {
  it('mỗi loại sự kiện tải lại đúng dữ liệu', () => {
    expect(keysFor({ type: 'notification.created' })).toEqual([['notifications']]);
    expect(keysFor({ type: 'claim.updated', claimId: 'c1' })).toEqual([['claims'], ['chats']]);
    expect(keysFor({ type: 'message.created', claimId: 'c1' })).toEqual([
      ['claims', 'c1'],
      ['chats'],
    ]);
    expect(keysFor({ type: 'message.created', scanId: 42 })).toEqual([
      ['tags', 'scans', '42'],
      ['chats'],
    ]);
  });

  it('sự kiện lạ thì không làm gì', () => {
    expect(keysFor({ type: 'khac' })).toEqual([]);
  });
});
