import { dismissNotificationAsync, getPresentedNotificationsAsync } from 'expo-notifications';

/** Kênh Android của tin nhắn, trùng `channelId` server gửi (`ExpoPushClient`). */
export const CHAT_CHANNEL = 'messages';

const TYPE = { claim: 'chat_message', scan: 'tag_message' } as const;

export const isChatNotification = (type: unknown) => type === TYPE.claim || type === TYPE.scan;

/**
 * Gỡ thông báo của cuộc chat vừa mở khỏi khay. Push do Android tự hiện lúc app không chạy chỉ nhận ra được qua `tag`
 * server đặt (`chat_message-<id>`), nằm trong định danh Expo trả về: `…?tag=<tag>&id=0`.
 */
export async function dismissChatNotification({
  kind,
  id,
}: {
  kind: keyof typeof TYPE;
  id: string;
}) {
  const tag = `tag=${TYPE[kind]}-${id}&`;
  const shown = await getPresentedNotificationsAsync();
  await Promise.all(
    shown
      .filter((n) => n.request.identifier.includes(tag))
      .map((n) => dismissNotificationAsync(n.request.identifier)),
  );
}
