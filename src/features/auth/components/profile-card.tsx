import { Text, View } from 'react-native';

import { t } from '@/i18n';
import type { Me } from '@/types/api';

import { Avatar } from './avatar';

/** Thẻ đầu tab "Hồ sơ": ảnh, tên, điểm uy tín và cách có thêm điểm. */
export function ProfileCard({ user }: { user: Me | null }) {
  return (
    <View className="gap-4 pt-2">
      <View className="flex-row items-center gap-4">
        <Avatar name={user?.displayName} url={user?.avatarUrl} size="lg" />
        <Text
          accessibilityRole="header"
          className="flex-1 font-serif text-title text-stone-900 dark:text-stone-50"
        >
          {user?.displayName}
        </Text>
      </View>
      <View
        accessible
        className="flex-row items-center gap-4 border-l-2 border-brand-700 bg-brand-50 px-4 py-3 dark:border-brand-300 dark:bg-brand-950"
      >
        <View className="flex-1 gap-0.5">
          <Text className="text-body font-semibold text-brand-900 dark:text-brand-100">
            {t('Điểm uy tín')}
          </Text>
          <Text className="text-label text-brand-800 dark:text-brand-200">
            {t('Thêm 10 điểm mỗi lần bạn trả đồ bằng mã QR')}
          </Text>
        </View>
        <Text className="font-serif text-display text-brand-800 dark:text-brand-200">
          {user?.reputation ?? 0}
        </Text>
      </View>
    </View>
  );
}
