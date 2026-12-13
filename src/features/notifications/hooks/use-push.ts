import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { type Href, router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { t } from '@/i18n';
import { queryClient } from '@/lib/query-client';

import { deletePushToken, markNotificationRead, savePushToken } from '../api/notifications-api';
import { CHAT_CHANNEL, isChatNotification } from '../utils/chat-notification';
import { notificationRoute } from '../utils/notification-route';
import { notificationKeys, refreshNotifications } from './use-notifications';

// ADR-08: app đang mở thì không hiện banner, chỉ cập nhật hộp thư (WebSocket cũng báo, đây là dự phòng).
// Tin nhắn không đưa vào khay luôn: kênh của nó ưu tiên cao nên vào khay là Android bật popup.
Notifications.setNotificationHandler({
  handleNotification: async ({ request }) => {
    void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    return {
      shouldShowBanner: false,
      shouldShowList: !isChatNotification(request.content.data?.type),
      shouldPlaySound: false,
      shouldSetBadge: false,
    };
  },
});

/** Token Expo của máy này sau khi đăng ký thành công, để gỡ khỏi server lúc đăng xuất. */
let registered: string | null = null;

async function register() {
  if (!Device.isDevice) return; // máy ảo không nhận được push
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: t('Thông báo Refound'),
      importance: AndroidImportance.DEFAULT,
    });
    // Android không cho app đổi mức ưu tiên của kênh đã tạo, nên tin nhắn cần kênh riêng mới bật popup được.
    await Notifications.setNotificationChannelAsync(CHAT_CHANNEL, {
      name: t('Tin nhắn'),
      importance: AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return; // tắt push thì vẫn còn hộp thư (FR-NOTI-02)
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  await savePushToken(data);
  registered = data;
}

/** Gọi trước khi xóa JWT: máy này thôi nhận push của tài khoản vừa đăng xuất. Lỗi mạng thì bỏ qua. */
export async function unregisterPush() {
  const token = registered;
  registered = null;
  if (token) await deletePushToken(token).catch(() => undefined);
}

function open(response: Notifications.NotificationResponse) {
  const { data } = response.notification.request.content;
  const id = typeof data?.notificationId === 'number' ? data.notificationId : null;
  if (id !== null) {
    void markNotificationRead(id)
      .then(refreshNotifications)
      .catch(() => undefined);
  }
  const type = typeof data?.type === 'string' ? data.type : undefined;
  const route = notificationRoute(type, data ?? {});
  router.push((route ?? '/inbox') as Href);
}

/**
 * Đăng ký push khi đã đăng nhập (FR-NOTI-01) và mở đúng màn khi chạm thông báo, kể cả khi chạm lúc app đang đóng
 * (`useLastNotificationResponse`).
 */
export function usePush(signedIn: boolean) {
  const last = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!signedIn) return;
    register().catch((e: unknown) => {
      if (__DEV__) console.warn('[push] đăng ký lỗi', e);
    });
  }, [signedIn]);

  useEffect(() => {
    if (signedIn && last) {
      open(last);
      Notifications.clearLastNotificationResponse();
    }
  }, [signedIn, last]);
}
