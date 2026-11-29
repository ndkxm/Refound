import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from './icon-button';

type Props = {
  title?: string;
  /** `close` cho màn dạng form (thoát, giữ bản nháp); mặc định quay lại. */
  back?: 'back' | 'close' | false;
  onBack?: () => void;
  right?: React.ReactNode;
};

/** Thanh đầu màn cho các màn ngoài tab: nút quay lại, tiêu đề giữa, chỗ cho một nút bên phải. */
export function Header({ title, back = 'back', onBack, right }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-row items-center border-b border-stone-200 bg-stone-50 px-2 pb-1 dark:border-stone-800 dark:bg-stone-950"
      style={{ paddingTop: insets.top + 4 }}
    >
      <View className="w-touch">
        {back ? (
          <IconButton
            icon={back === 'close' ? 'x' : 'chevron-left'}
            label={back === 'close' ? 'Đóng' : 'Quay lại'}
            onPress={onBack ?? (() => router.back())}
          />
        ) : null}
      </View>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        className="flex-1 text-center text-body font-semibold text-stone-900 dark:text-stone-100"
      >
        {title}
      </Text>
      <View className="w-touch items-end">{right}</View>
    </View>
  );
}

/** Nhãn nhỏ viết hoa tách các phần trong một màn. */
export function SectionLabel({ children, right }: { children: string; right?: React.ReactNode }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text
        accessibilityRole="header"
        className="text-caption font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400"
      >
        {children}
      </Text>
      {right}
    </View>
  );
}
