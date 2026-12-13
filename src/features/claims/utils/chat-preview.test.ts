import type { ChatSummary } from '@/types/api';

import { chatPreview, chatTitle } from './chat-preview';

const base: ChatSummary = {
  kind: 'claim',
  id: 'c1',
  title: 'Minh Anh',
  lastType: 'text',
  lastBody: 'Mai gặp',
  lastMine: false,
  lastAt: '2026-12-13T10:00:00+07:00',
  unread: false,
};

describe('chatPreview', () => {
  it('hiện tin chữ cuối, tin của mình có "Bạn: "', () => {
    expect(chatPreview(base)).toBe('Mai gặp');
    expect(chatPreview({ ...base, lastMine: true })).toBe('Bạn: Mai gặp');
  });

  it('ảnh, vị trí và cuộc chưa có tin vẫn có chữ', () => {
    expect(chatPreview({ ...base, lastType: 'image', lastBody: null })).toBe('[Ảnh]');
    expect(chatPreview({ ...base, lastType: 'location', lastBody: null, lastMine: true })).toBe(
      'Bạn: Vị trí đã chia sẻ',
    );
    expect(chatPreview({ ...base, lastType: null, lastBody: null })).toBe('Chưa có tin nhắn');
  });
});

describe('chatTitle', () => {
  it('người quét nhãn không được biết tên nhãn nên hiện tên chung', () => {
    expect(chatTitle(base)).toBe('Minh Anh');
    expect(chatTitle({ ...base, kind: 'scan', title: null })).toBe('Trò chuyện về nhãn QR');
  });
});
