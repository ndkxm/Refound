import { Alert, Switch, Text, View } from 'react-native';

import { Header, useThemeColors } from '@/components/ui';
import { useUpdatePrefs } from '@/features/notifications/hooks/use-notifications';
import { type Msg, t } from '@/i18n';
import { useAuthStore } from '@/stores/auth-store';
import type { NotificationPrefs } from '@/types/api';

const rows: { key: keyof NotificationPrefs; title: Msg; hint: Msg }[] = [
  {
    key: 'match',
    title: 'Món có thể khớp',
    hint: 'Khi có món giống đồ bạn mất, có người báo nhặt được, hoặc có người quét nhãn QR của bạn.',
  },
  { key: 'claim', title: 'Yêu cầu nhận đồ', hint: 'Gửi, chấp nhận, từ chối, bàn giao xong.' },
  { key: 'chat', title: 'Tin nhắn', hint: 'Tin nhắn mới khi đang hẹn trả đồ.' },
  { key: 'expiry', title: 'Hết hạn tin', hint: 'Tin sắp hết hạn hoặc đã hết hạn.' },
];

/** Bật/tắt push từng loại (FR-NOTI-03). Tắt push thì thông báo vẫn vào hộp thư. */
export default function NotificationSettingsScreen() {
  const theme = useThemeColors();
  const prefs = useAuthStore((s) => s.user?.notificationPrefs);
  const update = useUpdatePrefs();

  const toggle = (key: keyof NotificationPrefs, value: boolean) => {
    if (!prefs) return;
    update.mutate(
      { ...prefs, [key]: value },
      { onError: (e) => Alert.alert(t('Chưa lưu được'), e.message) },
    );
  };

  return (
    <>
      <Header title={t('Cài đặt thông báo')} />
      <View className="flex-1 gap-1 bg-stone-50 p-4 dark:bg-stone-950">
        <Text className="pb-2 text-label text-stone-500 dark:text-stone-400">
          {t('Tắt một loại thì máy không báo nữa, nhưng bạn vẫn xem được trong tab Thông báo.')}
        </Text>
        {rows.map((r) => (
          <View
            key={r.key}
            className="flex-row items-center gap-3 rounded-2xl bg-white px-4 py-3 dark:bg-stone-900"
          >
            <View className="flex-1 gap-0.5">
              <Text className="text-body font-semibold text-stone-900 dark:text-stone-100">
                {t(r.title)}
              </Text>
              <Text className="text-caption text-stone-500 dark:text-stone-400">{t(r.hint)}</Text>
            </View>
            <Switch
              accessibilityLabel={t(r.title)}
              value={prefs?.[r.key] ?? true}
              disabled={!prefs || update.isPending}
              onValueChange={(v) => toggle(r.key, v)}
              trackColor={{ true: theme.found, false: theme.border }}
            />
          </View>
        ))}
      </View>
    </>
  );
}
