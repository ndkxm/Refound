import { renderHook } from '@testing-library/react-native';

import type { ChatMessage } from '@/types/api';

import { markChatRead } from '../api/claims-api';
import { useMarkChatRead } from './use-chat';

jest.mock('../api/claims-api', () => ({ markChatRead: jest.fn(() => Promise.resolve()) }));
jest.mock('@/features/items/api/prepare-upload', () => ({}));
jest.mock('@/features/notifications/hooks/use-notifications', () => ({
  refreshNotifications: jest.fn(),
}));
jest.mock('@/lib/query-client', () => ({ queryClient: {} }));

const msg = (id: number, mine: boolean): ChatMessage => ({
  id,
  mine,
  body: 'x',
  imageUrl: null,
  location: null,
  createdAt: '2026-12-13T10:00:00+07:00',
});

it('đánh dấu đã đọc khi mở và mỗi khi người kia nhắn thêm, không gọi lại vì tin của mình', async () => {
  const called = jest.mocked(markChatRead);
  const { rerender } = await renderHook(
    (list: ChatMessage[] | undefined) => useMarkChatRead({ kind: 'claim', id: 'c1' }, list),
    { initialProps: undefined as ChatMessage[] | undefined },
  );
  expect(called).not.toHaveBeenCalled(); // chưa tải xong

  await rerender([msg(1, false)]);
  expect(called).toHaveBeenCalledTimes(1);
  expect(called).toHaveBeenCalledWith({ kind: 'claim', id: 'c1' });

  await rerender([msg(1, false), msg(2, true)]);
  expect(called).toHaveBeenCalledTimes(1);

  await rerender([msg(1, false), msg(2, true), msg(3, false)]);
  expect(called).toHaveBeenCalledTimes(2);
});
