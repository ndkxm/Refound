import { Pressable, Text, View } from 'react-native';

import { Icon, useThemeColors } from '@/components/ui';
import { t } from '@/i18n';
import type { GeoPoint, ItemType } from '@/types/api';
import { cn } from '@/utils/cn';

import { MiniMap } from './mini-map';

type Props = {
  type: ItemType;
  value: GeoPoint | null;
  radiusM: number | null;
  onPick: () => void;
  error?: string;
};

/** Ô vị trí trong form: chưa chọn thì là nút mở bản đồ; đã chọn thì xem trước kèm nút đổi. */
export function LocationField({ type, value, radiusM, onPick, error }: Props) {
  const theme = useThemeColors();

  if (!value) {
    return (
      <View className="gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Chọn vị trí trên bản đồ')}
          onPress={onPick}
          className={cn(
            'h-28 items-center justify-center gap-2 rounded-2xl border border-dashed bg-white active:bg-stone-100 dark:bg-stone-900 dark:active:bg-stone-800',
            error
              ? 'border-danger-700 dark:border-danger-300'
              : 'border-stone-400 dark:border-stone-600',
          )}
        >
          <Icon name="map-pin" size={26} color={theme.text} strokeWidth={1.75} />
          <Text className="text-label font-medium text-stone-800 dark:text-stone-200">
            {t('Chọn vị trí trên bản đồ')}
          </Text>
        </Pressable>
        {error ? (
          <Text
            accessibilityLiveRegion="polite"
            className="text-caption text-danger-700 dark:text-danger-300"
          >
            {error}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View className="gap-2">
      <MiniMap point={value} type={type} radiusM={type === 'lost' ? radiusM : null} height={150} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Đổi vị trí')}
        onPress={onPick}
        className="min-h-touch flex-row items-center gap-2 self-start rounded-full px-1 active:opacity-60"
      >
        <Icon name="map-pin" size={16} color={theme.found} />
        <Text className="text-label font-semibold text-brand-700 dark:text-brand-300">
          {t('Đổi vị trí')}
        </Text>
      </Pressable>
    </View>
  );
}
