import { ActivityIndicator, Pressable, Text } from 'react-native';

import { cn } from '@/utils/cn';

import { useThemeColors } from './theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'ghost-danger' | 'danger';
type Size = 'md' | 'lg';

const box: Record<Variant, string> = {
  primary: 'bg-brand-700 active:bg-brand-900 dark:bg-brand-300 dark:active:bg-brand-200',
  secondary:
    'border border-stone-300 bg-white active:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:active:bg-stone-800',
  ghost: 'active:bg-stone-200/60 dark:active:bg-stone-800',
  'ghost-danger': 'active:bg-danger-50 dark:active:bg-danger-950',
  danger: 'bg-danger-700 active:bg-danger-900 dark:bg-danger-300 dark:active:bg-danger-50',
};

const label: Record<Variant, string> = {
  primary: 'text-white dark:text-stone-950',
  secondary: 'text-stone-900 dark:text-stone-100',
  ghost: 'text-brand-700 dark:text-brand-300',
  'ghost-danger': 'text-danger-700 dark:text-danger-300',
  danger: 'text-white dark:text-stone-950',
};

const sizes: Record<Size, string> = {
  md: 'min-h-touch px-5',
  lg: 'min-h-[56px] px-6',
};

type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  /** Phần tử đứng trước chữ, ví dụ `<Icon />` hoặc logo. */
  icon?: React.ReactNode;
  accessibilityHint?: string;
  className?: string;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading,
  disabled,
  icon,
  accessibilityHint,
  className,
}: Props) {
  const theme = useThemeColors();
  const inactive = disabled || loading;
  const solid = variant === 'primary' || variant === 'danger';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      className={cn(
        'flex-row items-center justify-center gap-2.5 rounded-lg py-2',
        sizes[size],
        box[variant],
        inactive && 'opacity-50',
        className,
      )}
    >
      {loading ? <ActivityIndicator color={solid ? theme.onSolid : theme.spinner} /> : icon}
      <Text className={cn('shrink text-center text-body font-semibold', label[variant])}>
        {title}
      </Text>
    </Pressable>
  );
}
