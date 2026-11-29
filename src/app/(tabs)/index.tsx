import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton, Segmented, useThemeColors } from '@/components/ui';
import { ExploreMap } from '@/features/items/components/explore-map';
import { ItemFeed } from '@/features/items/components/item-feed';
import { useCurrentLocation } from '@/features/items/hooks/use-location';
import type { ItemType } from '@/types/api';

type Filter = 'all' | ItemType;

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'found', label: 'Nhặt được' },
  { value: 'lost', label: 'Bị mất' },
];

/** Tab "Khám phá": bản đồ hoặc danh sách tin đang mở, lọc theo loại. */
export default function Explore() {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const [filter, setFilter] = useState<Filter>('all');
  const [mode, setMode] = useState<'map' | 'list'>('map');
  const { point: me, locate } = useCurrentLocation();
  const type = filter === 'all' ? undefined : filter;
  // Chiều cao thanh lọc nổi (48) + lề, để nội dung bên dưới không bị che.
  const topInset = insets.top + 64;

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      {mode === 'map' ? (
        <ExploreMap type={type} me={me} onLocate={locate} topInset={topInset} />
      ) : (
        <ItemFeed type={type} me={me} topInset={topInset} />
      )}

      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 top-0 flex-row items-center gap-2 px-4"
        // Ở dạng danh sách, thanh lọc có nền để chữ cuộn bên dưới không lẫn vào. Đặt bằng style vì thêm
        // lớp bg-* theo điều kiện sau lần render đầu khiến NativeWind dựng lại component.
        style={{
          paddingTop: insets.top + 8,
          paddingBottom: mode === 'list' ? 8 : 0,
          backgroundColor: mode === 'list' ? theme.background : 'transparent',
        }}
      >
        <Segmented
          label="Lọc loại tin"
          options={filters}
          value={filter}
          onChange={setFilter}
          className="flex-1 shadow-md shadow-stone-900/15"
        />
        <IconButton
          icon={mode === 'map' ? 'list' : 'map'}
          label={mode === 'map' ? 'Xem dạng danh sách' : 'Xem trên bản đồ'}
          variant="floating"
          onPress={() => setMode(mode === 'map' ? 'list' : 'map')}
        />
      </View>
    </View>
  );
}
