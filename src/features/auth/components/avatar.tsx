import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { cn } from '@/utils/cn';

import { initials } from '../utils/initials';

type Props = { name?: string | null; url?: string | null; size?: 'md' | 'lg' };

/** Ảnh đại diện tròn; chưa có ảnh thì hiện chữ cái đầu trên nền xanh nhạt. */
export function Avatar({ name, url, size = 'md' }: Props) {
  const box = size === 'lg' ? 'h-20 w-20' : 'h-12 w-12';
  const px = size === 'lg' ? 80 : 48;
  if (url) {
    // expo-image không nhận className của NativeWind nên đặt kích thước bằng style.
    return (
      <Image
        source={{ uri: url }}
        accessibilityIgnoresInvertColors
        style={{ width: px, height: px, borderRadius: px / 2 }}
      />
    );
  }
  return (
    <View
      accessibilityElementsHidden
      className={cn(box, 'items-center justify-center rounded-full bg-brand-100 dark:bg-brand-900')}
    >
      <Text
        className={cn(
          'font-bold text-brand-800 dark:text-brand-100',
          size === 'lg' ? 'text-display' : 'text-body',
        )}
      >
        {initials(name)}
      </Text>
    </View>
  );
}
