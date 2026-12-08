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
import type { ItemType } from '@/types/api';

type TypeFilter = 'all' | ItemType;

const typeFilters: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'found', label: 'Nhặt được' },
  { value: 'lost', label: 'Bị mất' },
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
  // Hai hàng nổi cao 48 (lọc loại tin, hàng nút) + lề, để nội dung không bị che.
  const topInset = insets.top + 120;

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      {mode === 'map' ? (
        <ExploreMap filter={filter} me={me} onLocate={locate} topInset={topInset} heat={showHeat} />
      ) : (
        <ItemFeed
          filter={filter}
          me={me}
          topInset={topInset}
          onClearFilter={() => setFilter({ ...NO_FILTER, type: filter.type })}
        />
      )}

      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 top-0 gap-2 px-4"
        // Ở dạng danh sách, thanh lọc có nền để chữ cuộn bên dưới không lẫn vào. Đặt bằng style vì thêm
        // lớp bg-* theo điều kiện sau lần render đầu khiến NativeWind dựng lại component.
        style={{
          paddingTop: insets.top + 8,
          paddingBottom: mode === 'list' ? 8 : 0,
          backgroundColor: mode === 'list' ? theme.background : 'transparent',
        }}
      >
        {showHeat ? null : (
          <Segmented
            label="Lọc loại tin"
            options={typeFilters}
            value={filter.type ?? 'all'}
            onChange={(v) => setFilter({ ...filter, type: v === 'all' ? undefined : v })}
            className="shadow-md shadow-stone-900/15"
          />
        )}
        <View pointerEvents="box-none" className="flex-row items-center justify-end gap-2">
          {filtered && !panelOpen && !showHeat ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Đang lọc: ${summary}. Chạm để đổi bộ lọc`}
              onPress={() => setPanelOpen(true)}
              className="mr-auto min-h-[40px] shrink flex-row items-center gap-2 rounded-full bg-white px-4 py-1 shadow-md shadow-stone-900/15 dark:bg-stone-900"
            >
              <Icon name="sliders" size={16} color={theme.found} />
              <Text className="shrink text-label font-medium text-stone-800 dark:text-stone-200">
                {summary}
              </Text>
            </Pressable>
          ) : null}
          {mode === 'map' ? (
            <IconButton
              icon="flame"
              label={showHeat ? 'Tắt bản đồ nhiệt' : 'Bản đồ nhiệt nơi hay mất đồ'}
              variant="floating"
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
              label={filtered ? `Bộ lọc, đang lọc: ${summary}` : 'Lọc theo loại đồ và thời gian'}
              variant="floating"
              color={filtered ? theme.found : undefined}
              selected={panelOpen}
              onPress={() => setPanelOpen(!panelOpen)}
            />
          )}
          <IconButton
            icon={mode === 'map' ? 'list' : 'map'}
            label={mode === 'map' ? 'Xem dạng danh sách' : 'Xem trên bản đồ'}
            variant="floating"
            onPress={() => {
              setMode(mode === 'map' ? 'list' : 'map');
              setHeat(false);
            }}
          />
        </View>

        {panelOpen ? (
          <ExploreFilters
            filter={filter}
            onChange={setFilter}
            onClose={() => setPanelOpen(false)}
            maxHeight={height * 0.6}
          />
        ) : null}
      </View>
    </View>
  );
}
