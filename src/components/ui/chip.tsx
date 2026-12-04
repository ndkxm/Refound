import { Pressable, Text } from 'react-native';

import { cn } from '@/utils/cn';

import { Icon, type IconName } from './icon';
import { useThemeColors } from './theme';

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  disabled?: boolean;
  /** Mặc định chọn một (radio); `checkbox` khi chọn được nhiều. */
  role?: 'radio' | 'checkbox';
};

/** Viên chọn nhỏ: danh mục, mốc thời gian, bán kính. Cao 40dp (nhãn dài thì xuống dòng và cao thêm), vùng chạm nới bằng hitSlop. */
export function Chip({ label, selected, onPress, icon, disabled, role = 'radio' }: Props) {
  const theme = useThemeColors();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ checked: !!selected, disabled: !!disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      className={cn(
        'min-h-[40px] max-w-full flex-row items-center gap-1.5 rounded-full border px-4 py-2',
        selected
          ? 'border-stone-900 bg-stone-900 active:bg-stone-700 dark:border-stone-100 dark:bg-stone-100 dark:active:bg-stone-300'
          : 'border-stone-300 bg-white active:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:active:bg-stone-800',
        disabled && 'opacity-40',
      )}
    >
      {selected ? (
        <Icon name="check" size={16} color={theme.background} strokeWidth={2.5} />
      ) : icon ? (
        <Icon name={icon} size={16} color={theme.muted} />
      ) : null}
      <Text
        className={cn(
          'shrink text-label font-medium',
          selected ? 'text-white dark:text-stone-950' : 'text-stone-800 dark:text-stone-200',
        )}
      >
        {label}
      </Text>
    </Pressable>
  );
}
