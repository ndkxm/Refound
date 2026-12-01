import {
  Camera,
  type CameraRef,
  Map as MapView,
  type MapRef,
  Marker,
  type ViewStateChangeEvent,
} from '@maplibre/maplibre-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View, type NativeSyntheticEvent } from 'react-native';

import { IconButton, useThemeColors } from '@/components/ui';
import { DEFAULT_CENTER, DEFAULT_ZOOM, MAP_STYLE_URL, toLngLat } from '@/lib/map';
import type { GeoPoint } from '@/types/api';

import { useMapItems } from '../hooks/use-items';
import { hasExtraFilter, type ExploreFilter } from '../utils/explore-filter';
import { ItemPin } from './item-pin';
import { ItemRow } from './item-row';

type Props = {
  filter: ExploreFilter;
  me: GeoPoint | null;
  onLocate: () => Promise<GeoPoint | null>;
  /** Khoảng chừa phía trên cho thanh lọc nổi. */
  topInset: number;
};

/** Bản đồ tin đang mở trong khung đang xem. Chạm ghim để xem nhanh, chạm thẻ để mở chi tiết. */
export function ExploreMap({ filter, me, onLocate, topInset }: Props) {
  const theme = useThemeColors();
  const camera = useRef<CameraRef>(null);
  const map = useRef<MapRef>(null);
  const centered = useRef(false);
  const [bbox, setBbox] = useState<[number, number, number, number] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data, isFetching, isError, refetch } = useMapItems(filter, bbox);
  const items = data?.items ?? [];
  const selected = items.find((i) => i.id === selectedId) ?? null;

  // Lần đầu có vị trí người dùng thì bay tới đó một lần, sau đó để người dùng tự kéo.
  useEffect(() => {
    if (me && !centered.current) {
      centered.current = true;
      camera.current?.easeTo({ center: toLngLat(me), zoom: DEFAULT_ZOOM, duration: 600 });
    }
  }, [me]);

  const onRegion = (e: NativeSyntheticEvent<ViewStateChangeEvent>) => setBbox(e.nativeEvent.bounds);
  // Lấy khung ngay khi bản đồ tải xong, không chờ người dùng kéo lần đầu.
  const onLoaded = () => {
    void map.current
      ?.getBounds()
      .then(setBbox)
      .catch(() => {});
  };

  const locate = async () => {
    const p = me ?? (await onLocate());
    if (p) camera.current?.easeTo({ center: toLngLat(p), zoom: 16, duration: 500 });
  };

  return (
    <View className="flex-1">
      <MapView
        ref={map}
        style={{ flex: 1 }}
        mapStyle={MAP_STYLE_URL}
        compass={false}
        logo={false}
        touchPitch={false}
        attributionPosition={{ bottom: 8, left: 8 }}
        contentInset={{ top: topInset, bottom: 0, left: 0, right: 0 }}
        onRegionDidChange={onRegion}
        onDidFinishLoadingMap={onLoaded}
        onPress={() => setSelectedId(null)}
      >
        <Camera
          ref={camera}
          initialViewState={{ center: toLngLat(me ?? DEFAULT_CENTER), zoom: DEFAULT_ZOOM }}
        />
        {items.map((item) => (
          <Marker
            key={item.id}
            id={item.id}
            lngLat={toLngLat(item.publicLocation)}
            anchor="center"
            onPress={() => setSelectedId(item.id)}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Tin ${item.type === 'found' ? 'nhặt được' : 'bị mất'}`}
              onPress={() => setSelectedId(item.id)}
              hitSlop={8}
            >
              <ItemPin type={item.type} selected={item.id === selectedId} />
            </Pressable>
          </Marker>
        ))}
      </MapView>

      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 items-center"
        style={{ top: topInset + 8 }}
      >
        {isFetching ? (
          <StatusPill>
            <ActivityIndicator size="small" color={theme.spinner} />
            <Text className="text-label text-stone-700 dark:text-stone-300">Đang tải tin…</Text>
          </StatusPill>
        ) : isError ? (
          <Pressable accessibilityRole="button" onPress={() => void refetch()}>
            <StatusPill>
              <Text className="text-label text-danger-700 dark:text-danger-300">
                Chưa tải được tin · Chạm để thử lại
              </Text>
            </StatusPill>
          </Pressable>
        ) : data && items.length === 0 ? (
          <StatusPill>
            <Text className="text-label text-stone-700 dark:text-stone-300">
              {hasExtraFilter(filter)
                ? 'Không có tin nào khớp bộ lọc trong khu vực này'
                : 'Chưa có tin nào trong khu vực này'}
            </Text>
          </StatusPill>
        ) : null}
      </View>

      <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0 gap-3 p-4">
        <View pointerEvents="box-none" className="items-end">
          <IconButton
            icon="locate"
            label="Về vị trí của tôi"
            variant="floating"
            onPress={() => void locate()}
          />
        </View>
        {selected ? (
          <View className="rounded-2xl shadow-lg shadow-stone-900/25">
            <ItemRow item={selected} from={me} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

function StatusPill({ children }: { children: React.ReactNode }) {
  return (
    <View
      accessibilityLiveRegion="polite"
      className="flex-row items-center gap-2 rounded-full bg-white px-4 py-2 shadow-md shadow-stone-900/15 dark:bg-stone-900"
    >
      {children}
    </View>
  );
}
