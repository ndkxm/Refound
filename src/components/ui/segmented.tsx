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

/** Nhóm nút chuyển qua lại (một lựa chọn), mục đang chọn dùng nền màu thương hiệu. */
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
      className={cn(
        'flex-row rounded-lg border border-stone-300 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-900',
        className,
      )}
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
              'min-h-[44px] flex-1 items-center justify-center rounded-md px-2 py-1',
              selected ? 'bg-brand-700 dark:bg-brand-300' : 'bg-stone-100 dark:bg-stone-900',
            )}
          >
            <Text
              className={cn(
                'text-center text-label font-semibold',
                selected ? 'text-white dark:text-stone-950' : 'text-stone-600 dark:text-stone-400',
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
