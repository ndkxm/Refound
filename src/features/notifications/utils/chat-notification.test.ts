import { dismissNotificationAsync, getPresentedNotificationsAsync } from 'expo-notifications';

import { dismissChatNotification, isChatNotification } from './chat-notification';

jest.mock('expo-notifications', () => ({
  getPresentedNotificationsAsync: jest.fn(),
  dismissNotificationAsync: jest.fn(() => Promise.resolve()),
}));

/** Định danh Expo đặt cho thông báo do Android tự hiện lúc app không chạy. */
const shown = (tag: string) => ({
  request: { identifier: `expo-notifications://foreign_notifications?tag=${tag}&id=0` },
});

it('mở cuộc chat thì chỉ gỡ thông báo của đúng cuộc đó', async () => {
  jest
    .mocked(getPresentedNotificationsAsync)
    .mockResolvedValue([
      shown('tag_message-1'),
      shown('tag_message-12'),
      shown('chat_message-1'),
      { request: { identifier: '0:17' } },
    ] as never);

  await dismissChatNotification({ kind: 'scan', id: '1' });

  expect(dismissNotificationAsync).toHaveBeenCalledTimes(1);
  expect(dismissNotificationAsync).toHaveBeenCalledWith(shown('tag_message-1').request.identifier);
});

it('nhận ra thông báo chat', () => {
  expect(isChatNotification('chat_message')).toBe(true);
  expect(isChatNotification('tag_message')).toBe(true);
  expect(isChatNotification('tag_scanned')).toBe(false);
  expect(isChatNotification(undefined)).toBe(false);
});
