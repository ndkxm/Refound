import { useId, useState } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

import { cn } from '@/utils/cn';

import { useThemeColors } from './theme';

type Props = Omit<TextInputProps, 'className'> & {
  label: string;
  /** Lỗi hiện dưới ô (ví dụ `fieldState.error?.message` của react-hook-form). */
  error?: string;
  hint?: string;
  /** Hiện "12/1000" bên phải nhãn khi có `maxLength`. */
  showCount?: boolean;
  className?: string;
  ref?: React.Ref<React.ComponentRef<typeof TextInput>>;
};

export function TextField({
  label,
  error,
  hint,
  showCount,
  className,
  ref,
  multiline,
  onFocus,
  onBlur,
  ...input
}: Props) {
  const theme = useThemeColors();
  const id = useId();
  const [focused, setFocused] = useState(false);
  const count = typeof input.value === 'string' ? input.value.length : 0;

  return (
    <View className={cn('gap-1.5', className)}>
      <View className="flex-row items-baseline justify-between">
        <Text nativeID={id} className="text-label font-semibold text-stone-800 dark:text-stone-200">
          {label}
        </Text>
        {showCount && input.maxLength ? (
          <Text className="text-caption text-stone-500 dark:text-stone-400">
            {count}/{input.maxLength}
          </Text>
        ) : null}
      </View>
      <TextInput
        ref={ref}
        accessibilityLabelledBy={id}
        accessibilityHint={error ?? hint}
        placeholderTextColor={theme.placeholder}
        cursorColor={theme.spinner}
        selectionColor={theme.spinner}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        className={cn(
          'rounded-lg border bg-white px-4 py-3 text-body text-stone-900 dark:bg-stone-900 dark:text-stone-100',
          multiline ? 'min-h-[112px]' : 'min-h-touch',
          error
            ? 'border-danger-700 dark:border-danger-300'
            : focused
              ? 'border-brand-700 dark:border-brand-300'
              : 'border-stone-300 dark:border-stone-700',
        )}
        {...input}
      />
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          className="text-caption text-danger-700 dark:text-danger-300"
        >
          {error}
        </Text>
      ) : hint ? (
        <Text className="text-caption text-stone-500 dark:text-stone-400">{hint}</Text>
      ) : null}
    </View>
  );
}
