import { Pressable, View } from 'react-native';

import { cn } from '@/utils/cn';

type Props = {
  children: React.ReactNode;
  /** Có `onPress` thì cả thẻ là một nút; cần `accessibilityLabel` mô tả thẻ. */
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  className?: string;
};

const base =
  'rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900';

export function Card({
  children,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  className,
}: Props) {
  if (!onPress) return <View className={cn(base, className)}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      className={cn(base, 'min-h-touch active:bg-stone-100 dark:active:bg-stone-800', className)}
    >
      {children}
    </Pressable>
  );
}
