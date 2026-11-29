import { Pressable, Text, View } from 'react-native';

import { cn } from '@/utils/cn';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Tên nhóm cho trình đọc màn hình, ví dụ "Lọc loại tin". */
  label: string;
  className?: string;
};

/** Nhóm nút chuyển qua lại (một lựa chọn), nền xám, mục đang chọn nổi lên nền trắng. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: Props<T>) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className={cn('flex-row rounded-full bg-stone-200 p-1 dark:bg-stone-800', className)}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(o.value)}
            // Hai nhánh cùng loại lớp (chỉ đổi màu nền): thêm/bớt lớp như shadow-* giữa hai lần render
            // khiến NativeWind phải dựng lại component và văng lỗi khi in cảnh báo.
            className={cn(
              'h-10 flex-1 items-center justify-center rounded-full px-3',
              selected ? 'bg-white dark:bg-stone-950' : 'bg-stone-200 dark:bg-stone-800',
            )}
          >
            <Text
              numberOfLines={1}
              className={cn(
                'text-label font-semibold',
                selected
                  ? 'text-stone-900 dark:text-stone-50'
                  : 'text-stone-600 dark:text-stone-400',
              )}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
