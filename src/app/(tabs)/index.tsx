import { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, IconButton, Segmented, useThemeColors } from '@/components/ui';
import { ExploreFilters, useFilterSummary } from '@/features/items/components/explore-filters';
import { ExploreMap } from '@/features/items/components/explore-map';
import { ItemFeed } from '@/features/items/components/item-feed';
import { useCurrentLocation } from '@/features/items/hooks/use-location';
import {
  hasExtraFilter,
  NO_FILTER,
  type ExploreFilter,
} from '@/features/items/utils/explore-filter';
import { t } from '@/i18n';
import type { ItemType } from '@/types/api';

type TypeFilter = 'all' | ItemType;

const typeFilters = (): { value: TypeFilter; label: string }[] => [
  { value: 'all', label: t('Tất cả') },
  { value: 'found', label: t('Nhặt được') },
  { value: 'lost', label: t('Bị mất') },
];

/** Tab "Khám phá": bản đồ hoặc danh sách tin đang mở, lọc theo loại, danh mục, thời gian (FR-ITEM-03). */
export default function Explore() {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const { height } = useWindowDimensions();
  const [filter, setFilter] = useState<ExploreFilter>(NO_FILTER);
  const [panelOpen, setPanelOpen] = useState(false);
  const [mode, setMode] = useState<'map' | 'list'>('map');
  // Bản đồ nhiệt chỉ có ở dạng bản đồ; bật thì ẩn bộ lọc tin vì lớp nhiệt không lọc theo loại tin.
  const [heat, setHeat] = useState(false);
  const showHeat = heat && mode === 'map';
  const { point: me, locate } = useCurrentLocation();
  const filtered = hasExtraFilter(filter);
  const summary = useFilterSummary(filter);
  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      <View
        className="gap-2 border-b border-stone-300 px-4 pb-3 dark:border-stone-700"
        style={{ paddingTop: insets.top + 4 }}
      >
        <View className="flex-row items-center">
          <Text
            accessibilityRole="header"
            className="flex-1 font-serif text-title text-stone-900 dark:text-stone-50"
          >
            {showHeat ? t('Bản đồ nhiệt') : t('Khám phá')}
          </Text>
          {mode === 'map' ? (
            <IconButton
              icon="flame"
              label={showHeat ? t('Tắt bản đồ nhiệt') : t('Bản đồ nhiệt nơi hay mất đồ')}
              color={showHeat ? theme.lost : undefined}
              selected={showHeat}
              onPress={() => {
                setHeat(!heat);
                setPanelOpen(false);
              }}
            />
          ) : null}
          {showHeat ? null : (
            <IconButton
              icon="sliders"
              label={
                filtered ? t('Bộ lọc, đang lọc: {0}', summary) : t('Lọc theo loại đồ và thời gian')
              }
              color={filtered || panelOpen ? theme.found : undefined}
              selected={panelOpen}
              onPress={() => setPanelOpen(!panelOpen)}
            />
          )}
          <IconButton
            icon={mode === 'map' ? 'list' : 'map'}
            label={mode === 'map' ? t('Xem dạng danh sách') : t('Xem trên bản đồ')}
            onPress={() => {
              setMode(mode === 'map' ? 'list' : 'map');
              setHeat(false);
            }}
          />
        </View>
        {showHeat ? null : (
          <Segmented
            label={t('Lọc loại tin')}
            options={typeFilters()}
            value={filter.type ?? 'all'}
            onChange={(v) => setFilter({ ...filter, type: v === 'all' ? undefined : v })}
          />
        )}
        {filtered && !panelOpen && !showHeat ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Đang lọc: {0}. Chạm để đổi bộ lọc', summary)}
            onPress={() => setPanelOpen(true)}
            className="min-h-touch flex-row items-center gap-2"
          >
            <Icon name="sliders" size={16} color={theme.found} />
            <Text className="flex-1 text-label text-brand-800 dark:text-brand-200">{summary}</Text>
          </Pressable>
        ) : null}
      </View>
      <View className="flex-1">
        {mode === 'map' ? (
          <ExploreMap filter={filter} me={me} onLocate={locate} topInset={0} heat={showHeat} />
        ) : (
          <ItemFeed
            filter={filter}
            me={me}
            topInset={0}
            onClearFilter={() => setFilter({ ...NO_FILTER, type: filter.type })}
          />
        )}
        {panelOpen ? (
          <View className="absolute inset-x-3 top-2">
            <ExploreFilters
              filter={filter}
              onChange={setFilter}
              onClose={() => setPanelOpen(false)}
              maxHeight={height * 0.5}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}
