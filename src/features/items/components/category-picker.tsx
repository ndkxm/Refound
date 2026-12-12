import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Chip, useThemeColors } from '@/components/ui';
import { t, tr } from '@/i18n';
import type { Category } from '@/types/api';

import { useCategories } from '../hooks/use-items';

type Props = {
  value: string;
  onChange: (category: Category) => void;
  error?: string;
};

/** Chọn một danh mục; danh mục giấy tờ, thẻ có ổ khóa vì ảnh của chúng không công khai (BR-08). */
export function CategoryPicker({ value, onChange, error }: Props) {
  const theme = useThemeColors();
  const categories = useCategories();

  if (categories.isPending)
    return <ActivityIndicator style={{ alignSelf: 'flex-start' }} color={theme.spinner} />;
  if (categories.isError) {
    return (
      <Pressable accessibilityRole="button" onPress={() => void categories.refetch()}>
        <Text className="text-label text-danger-700 dark:text-danger-300">
          {t('Chưa tải được danh mục. Chạm để thử lại.')}
        </Text>
      </Pressable>
    );
  }

  return (
    <View className="gap-2">
      <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
        {categories.data.map((c) => (
          <Chip
            key={c.code}
            label={tr(c.nameVi)}
            icon={c.sensitive ? 'lock' : undefined}
            selected={c.code === value}
            onPress={() => onChange(c)}
          />
        ))}
      </View>
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          className="text-caption text-danger-700 dark:text-danger-300"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
