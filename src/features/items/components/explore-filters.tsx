import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { Button, Chip, useThemeColors } from '@/components/ui';
import { t, tr } from '@/i18n';

import { useCategories, useCategoryName } from '../hooks/use-items';
import { NO_FILTER, PERIODS, type ExploreFilter } from '../utils/explore-filter';

type Props = {
  filter: ExploreFilter;
  onChange: (filter: ExploreFilter) => void;
  onClose: () => void;
  maxHeight: number;
};

/** Bảng chọn danh mục và thời gian của "Khám phá" (FR-ITEM-03). Đổi là lọc ngay, "Xong" chỉ đóng bảng. */
export function ExploreFilters({ filter, onChange, onClose, maxHeight }: Props) {
  const theme = useThemeColors();
  const categories = useCategories();

  return (
    <View
      className="rounded-2xl bg-white shadow-lg shadow-stone-900/25 dark:bg-stone-900"
      style={{ maxHeight }}
    >
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <View className="gap-2">
          <Text
            accessibilityRole="header"
            className="text-label font-semibold text-stone-900 dark:text-stone-100"
          >
            {t('Thời gian nhặt được / làm mất')}
          </Text>
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
            {PERIODS.map((p) => (
              <Chip
                key={p.key}
                label={t(p.label)}
                selected={filter.period === p.key}
                onPress={() => onChange({ ...filter, period: p.key })}
              />
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text
            accessibilityRole="header"
            className="text-label font-semibold text-stone-900 dark:text-stone-100"
          >
            {t('Loại đồ')}
          </Text>
          {categories.isPending ? (
            <ActivityIndicator style={{ alignSelf: 'flex-start' }} color={theme.spinner} />
          ) : categories.isError ? (
            <Pressable accessibilityRole="button" onPress={() => void categories.refetch()}>
              <Text className="text-label text-danger-700 dark:text-danger-300">
                {t('Chưa tải được danh mục. Chạm để thử lại.')}
              </Text>
            </Pressable>
          ) : (
            <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
              <Chip
                label={t('Mọi loại')}
                selected={!filter.category}
                onPress={() => onChange({ ...filter, category: undefined })}
              />
              {categories.data.map((c) => (
                <Chip
                  key={c.code}
                  label={tr(c.nameVi)}
                  selected={filter.category === c.code}
                  onPress={() => onChange({ ...filter, category: c.code })}
                />
              ))}
            </View>
          )}
        </View>

        <View className="flex-row gap-2">
          <Button
            title={t('Bỏ lọc')}
            variant="ghost"
            onPress={() => onChange({ ...NO_FILTER, type: filter.type })}
            className="flex-1"
          />
          <Button title={t('Xong')} onPress={onClose} className="flex-1" />
        </View>
      </ScrollView>
    </View>
  );
}

/** Dòng tóm tắt bộ lọc đang bật, ví dụ "Tai nghe · 7 ngày qua". */
export function useFilterSummary(filter: ExploreFilter): string {
  const categoryName = useCategoryName();
  const parts: string[] = [];
  if (filter.category) parts.push(categoryName(filter.category));
  const period = PERIODS.find((p) => p.key === filter.period);
  if (period && period.key !== 'any') parts.push(t(period.label));
  return parts.join(' · ');
}
