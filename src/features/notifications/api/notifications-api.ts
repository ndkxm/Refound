import { api } from '@/lib/api-client';
import type { Me, NotificationPage, NotificationPrefs } from '@/types/api';

export const listNotifications = (cursor?: string | null) =>
  api<NotificationPage>(
    `/notifications?limit=20${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
  );

export const markNotificationRead = (id: number) =>
  api<void>(`/notifications/${id}/read`, { method: 'POST' });

export const markAllNotificationsRead = () =>
  api<void>('/notifications/read-all', { method: 'POST' });

/** Xóa hết thông báo của chính mình. */
export const deleteAllNotifications = () => api<void>('/notifications', { method: 'DELETE' });

export const savePushToken = (token: string) =>
  api<void>('/me/push-token', { method: 'PUT', body: { token } });

export const deletePushToken = (token: string) =>
  api<void>('/me/push-token', { method: 'DELETE', body: { token } });

/** FR-NOTI-03: gửi đủ bốn ô. */
export const updateNotificationPrefs = (prefs: NotificationPrefs) =>
  api<Me>('/me/notification-prefs', { method: 'PUT', body: prefs });
