import { Pressable } from 'react-native';

import { cn } from '@/utils/cn';

import { Icon, type IconName } from './icon';

type Props = {
  icon: IconName;
  /** Bắt buộc: nút chỉ có icon phải có tên cho trình đọc màn hình. */
  label: string;
  onPress?: () => void;
  /** `floating`: nền trắng có bóng, dùng nổi trên bản đồ hoặc ảnh. */
  variant?: 'plain' | 'floating';
  color?: string;
  selected?: boolean;
  className?: string;
};

export function IconButton({
  icon,
  label,
  onPress,
  variant = 'plain',
  color,
  selected,
  className,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      hitSlop={4}
      onPress={onPress}
      className={cn(
        'h-touch w-touch items-center justify-center rounded-lg',
        variant === 'floating'
          ? 'border border-stone-200 bg-white shadow-sm shadow-stone-900/15 active:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:active:bg-stone-800'
          : 'active:bg-stone-200/60 dark:active:bg-stone-800',
        className,
      )}
    >
      <Icon name={icon} size={22} color={color} />
    </Pressable>
  );
}
