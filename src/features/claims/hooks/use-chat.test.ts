import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import type { ChatMessage } from '@/types/api';

import { dismissChatNotification } from '@/features/notifications/utils/chat-notification';

import { markChatRead } from '../api/claims-api';
import { useMarkChatRead } from './use-chat';

jest.mock('../api/claims-api', () => ({ markChatRead: jest.fn(() => Promise.resolve()) }));
jest.mock('@/features/items/api/prepare-upload', () => ({}));
jest.mock('@/features/notifications/hooks/use-notifications', () => ({
  refreshNotifications: jest.fn(),
}));
jest.mock('@/features/notifications/utils/chat-notification', () => ({
  dismissChatNotification: jest.fn(() => Promise.resolve()),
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

it('rời app khi đang mở cuộc chat thì tin tới chưa tính là đã đọc, quay lại mới tính', async () => {
  const called = jest.mocked(markChatRead);
  const dismissed = jest.mocked(dismissChatNotification);
  called.mockClear();
  dismissed.mockClear();
  let notify: (s: AppStateStatus) => void = () => undefined;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, cb) => {
    notify = cb as typeof notify;
    return { remove: jest.fn() } as never;
  });
  const go = (s: AppStateStatus) =>
    act(async () => {
      AppState.currentState = s;
      notify(s);
    });

  AppState.currentState = 'active';
  const { rerender } = await renderHook(
    (list: ChatMessage[]) => useMarkChatRead({ kind: 'claim', id: 'c1' }, list),
    { initialProps: [msg(1, false)] },
  );
  expect(called).toHaveBeenCalledTimes(1);

  await go('background');
  await rerender([msg(1, false), msg(2, false)]);
  expect(called).toHaveBeenCalledTimes(1);
  expect(dismissed).toHaveBeenCalledTimes(1);

  await go('active');
  expect(called).toHaveBeenCalledTimes(2);
  expect(dismissed).toHaveBeenCalledTimes(2);
  expect(dismissed).toHaveBeenLastCalledWith({ kind: 'claim', id: 'c1' });
});
