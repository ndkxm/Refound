import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';

import { IconButton } from './icon-button';

type Props = {
  title?: string;
  /** `close` cho màn dạng form (thoát, giữ bản nháp); mặc định quay lại. */
  back?: 'back' | 'close' | false;
  onBack?: () => void;
  right?: React.ReactNode;
};

/** Thanh đầu màn cho các màn ngoài tab: nút quay lại, tiêu đề, chỗ cho một nút bên phải. */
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
            label={back === 'close' ? t('Đóng') : t('Quay lại')}
            onPress={onBack ?? (() => router.back())}
          />
        ) : null}
      </View>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        className="flex-1 px-2 font-serif text-title text-stone-900 dark:text-stone-100"
      >
        {title}
      </Text>
      <View className="w-touch items-end">{right}</View>
    </View>
  );
}

/** Tiêu đề từng phần trong màn. */
export function SectionLabel({ children, right }: { children: string; right?: React.ReactNode }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text
        accessibilityRole="header"
        className="shrink font-serif text-title text-stone-900 dark:text-stone-100"
      >
        {children}
      </Text>
      {right}
    </View>
  );
}
