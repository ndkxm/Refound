import { Image } from 'expo-image';
import { View } from 'react-native';

import { Icon, useThemeColors } from '@/components/ui';
import type { ItemType } from '@/types/api';
import { cn } from '@/utils/cn';

type Props = {
  url: string | null;
  type: ItemType;
  /** Tin giấy tờ, thẻ: không có ảnh công khai (BR-08), hiện ổ khóa. */
  sensitive: boolean;
  size: number;
};

/** Ảnh nhỏ của tin; không có ảnh thì ô màu theo loại tin kèm icon. */
export function ItemThumb({ url, type, sensitive, size }: Props) {
  const theme = useThemeColors();
  if (url) {
    // expo-image không nhận className của NativeWind nên đặt kích thước bằng style.
    return (
      <Image
        source={{ uri: url }}
        contentFit="cover"
        transition={150}
        accessibilityIgnoresInvertColors
        style={{ width: size, height: size, borderRadius: 12, backgroundColor: theme.border }}
      />
    );
  }
  return (
    <View
      style={{ width: size, height: size }}
      className={cn(
        'items-center justify-center rounded-xl',
        type === 'found' ? 'bg-brand-50 dark:bg-brand-950' : 'bg-lost-50 dark:bg-lost-950',
      )}
    >
      <Icon
        name={sensitive ? 'lock' : type === 'found' ? 'package' : 'help'}
        size={Math.round(size * 0.38)}
        color={type === 'found' ? theme.found : theme.lost}
        strokeWidth={1.75}
      />
    </View>
  );
}
