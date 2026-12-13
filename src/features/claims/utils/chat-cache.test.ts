import type { ChatMessage } from '@/types/api';

import { chatKey, chatPath, latestReceivedId, withSent } from './chat-cache';

const msg = (id: number, body = `m${id}`): ChatMessage => ({
  id,
  mine: true,
  body,
  imageUrl: null,
  location: null,
  createdAt: '2026-12-06T10:00:00+07:00',
});

describe('withSent', () => {
  it('thay tin tạm bằng tin server trả về', () => {
    expect(withSent([msg(1), msg(-5, 'chào')], -5, msg(2, 'chào'))).toEqual([
      msg(1),
      msg(2, 'chào'),
    ]);
  });

  it('lần tải lại đã mang tin về trước thì không thêm trùng', () => {
    expect(withSent([msg(1), msg(2), msg(-5)], -5, msg(2))).toEqual([msg(1), msg(2)]);
  });

  it('tin của bên kia đến sau vẫn xếp theo id, tin khác còn đang gửi nằm cuối', () => {
    expect(withSent([msg(1), msg(4), msg(-5), msg(-6)], -5, msg(3))).toEqual([
      msg(1),
      msg(3),
      msg(4),
      msg(-6),
    ]);
  });

  it('cache trống (chưa tải xong) vẫn có tin vừa gửi', () => {
    expect(withSent(undefined, -5, msg(2))).toEqual([msg(2)]);
  });
});

describe('chatPath, chatKey', () => {
  it('chat claim và chat lượt quét nhãn đi đường riêng, khóa riêng', () => {
    expect(chatPath({ kind: 'claim', id: 'c1' })).toBe('/claims/c1/messages');
    expect(chatPath({ kind: 'scan', id: '42' })).toBe('/tags/scans/42/messages');
    expect(chatKey({ kind: 'claim', id: 'c1' })).toEqual(['claims', 'c1', 'messages']);
    expect(chatKey({ kind: 'scan', id: '42' })).toEqual(['tags', 'scans', '42', 'messages']);
  });
});

describe('latestReceivedId', () => {
  it('lấy tin mới nhất của người kia, bỏ qua tin của mình và tin đang gửi', () => {
    expect(latestReceivedId([{ ...msg(1), mine: false }, msg(2), msg(-5)])).toBe(1);
  });

  it('chưa tải xong hoặc người kia chưa nhắn thì null', () => {
    expect(latestReceivedId(undefined)).toBeNull();
    expect(latestReceivedId([msg(1)])).toBeNull();
  });
});
