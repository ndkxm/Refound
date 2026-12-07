import { notificationRoute } from './notification-route';

const ID = '3f2b8c1e-9a4d-4e5f-8b6a-1c2d3e4f5a6b';

describe('notificationRoute', () => {
  it('thông báo claim và chat mở chi tiết yêu cầu', () => {
    expect(notificationRoute('claim_accepted', { screen: 'claim', id: ID })).toBe(`/claims/${ID}`);
    expect(notificationRoute('chat_message', { screen: 'claim', id: ID })).toBe(`/claims/${ID}`);
  });

  it('báo khớp mở danh sách món có thể khớp, hết hạn mở chi tiết tin', () => {
    expect(notificationRoute('match_found', { screen: 'item', id: ID })).toBe(
      `/items/${ID}/matches`,
    );
    expect(notificationRoute('match_found_finder', { screen: 'item', id: ID })).toBe(
      `/items/${ID}/matches`,
    );
    expect(notificationRoute('found_reported', { screen: 'item', id: ID })).toBe(
      `/items/${ID}/matches`,
    );
    expect(notificationRoute('item_expiring', { screen: 'item', id: ID })).toBe(`/items/${ID}`);
  });

  it('dữ liệu thiếu hoặc lạ thì không điều hướng', () => {
    expect(notificationRoute('claim_accepted', {})).toBeNull();
    expect(notificationRoute('claim_accepted', { screen: 'claim', id: '../../admin' })).toBeNull();
    expect(notificationRoute('claim_accepted', { screen: 'admin', id: ID })).toBeNull();
    expect(notificationRoute(undefined, { screen: 'item', id: 42 })).toBeNull();
  });
});
