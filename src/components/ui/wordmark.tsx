import { Text, View } from 'react-native';

import { Icon } from './icon';
import { useThemeColors } from './theme';

/** Tên app kèm ghim bản đồ, dùng ở màn đăng nhập và đầu tab. */
export function Wordmark() {
  const theme = useThemeColors();
  return (
    <View accessible accessibilityLabel="Refound" className="flex-row items-center gap-2">
      <View className="h-8 w-8 items-center justify-center rounded-xl bg-brand-700 dark:bg-brand-300">
        <Icon name="map-pin" size={18} color={theme.onSolid} strokeWidth={2.25} />
      </View>
      <Text className="text-title font-bold tracking-tight text-stone-900 dark:text-stone-50">
        Refound
      </Text>
    </View>
  );
}
