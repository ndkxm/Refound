import {
  Camera,
  type CameraRef,
  Map as MapView,
  type MapRef,
  Marker,
  type ViewStateChangeEvent,
} from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View, type NativeSyntheticEvent } from 'react-native';

import { IconButton, useThemeColors } from '@/components/ui';
import { t } from '@/i18n';
import { DEFAULT_CENTER, DEFAULT_ZOOM, MAP_STYLE_URL, toLngLat } from '@/lib/map';
import type { GeoPoint } from '@/types/api';

import { useHeatmap, useMapItems } from '../hooks/use-items';
import { hasExtraFilter, type ExploreFilter } from '../utils/explore-filter';
import { heatFeatures } from '../utils/heat-features';
import { HeatLayer, HourPicker } from './explore-heat';
import { ItemPin } from './item-pin';
import { ItemRow } from './item-row';
import { PlaceSearch } from './place-search';

type Props = {
  filter: ExploreFilter;
  me: GeoPoint | null;
  onLocate: () => Promise<GeoPoint | null>;
  /** Khoảng chừa phía trên cho thanh lọc nổi. */
  topInset: number;
  /** Bản đồ nhiệt nơi hay mất đồ (FR-HEAT-01) thay cho ghim tin. */
  heat?: boolean;
};

/**
 * Bản đồ tin đang mở trong khung đang xem. Chạm ghim để xem nhanh, chạm thẻ để mở chi tiết.
 * Chế độ nhiệt: thay ghim bằng lớp nhiệt theo khung giờ, không tải tin.
 */
export function ExploreMap({ filter, me, onLocate, topInset, heat = false }: Props) {
  const theme = useThemeColors();
  const camera = useRef<CameraRef>(null);
  const map = useRef<MapRef>(null);
  const centered = useRef(false);
  const [bbox, setBbox] = useState<[number, number, number, number] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data, isFetching, isError, isPaused, isPlaceholderData, refetch } = useMapItems(
    filter,
    heat ? null : bbox,
  );
  const items = heat ? [] : (data?.items ?? []);
  const [hour, setHour] = useState<number | null>(null);
  const heatmap = useHeatmap(hour, heat);
  const heatData = useMemo(() => heatFeatures(heatmap.data ?? []), [heatmap.data]);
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

  const mapCenter = (): GeoPoint =>
    bbox ? { lng: (bbox[0] + bbox[2]) / 2, lat: (bbox[1] + bbox[3]) / 2 } : (me ?? DEFAULT_CENTER);

  const goTo = (p: GeoPoint) => {
    centered.current = true; // vị trí của mình tới sau thì không kéo bản đồ đi chỗ khác
    camera.current?.easeTo({ center: toLngLat(p), zoom: 16, duration: 500 });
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
        {heat ? <HeatLayer data={heatData} /> : null}
        {items.map((item) => (
          <Marker
            key={item.id}
            id={item.id}
            lngLat={toLngLat(item.publicLocation)}
            anchor="center"
            onPress={(e) => {
              // MapLibre v11: onPress của Marker lan lên Map, Map lại bỏ chọn ngay.
              e.stopPropagation();
              setSelectedId(item.id);
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.type === 'found' ? t('Tin nhặt được') : t('Tin bị mất')}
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
        <View pointerEvents="box-none" className="w-full px-3 pb-2">
          <PlaceSearch center={mapCenter} onPick={goTo} />
        </View>
        {heat ? (
          heatmap.isFetching ? (
            <StatusPill>
              <ActivityIndicator size="small" color={theme.spinner} />
              <Text className="text-label text-stone-700 dark:text-stone-300">
                {t('Đang tải bản đồ nhiệt…')}
              </Text>
            </StatusPill>
          ) : heatmap.isError ? (
            <Pressable accessibilityRole="button" onPress={() => void heatmap.refetch()}>
              <StatusPill>
                <Text className="text-label text-danger-700 dark:text-danger-300">
                  {t('Chưa tải được bản đồ nhiệt · Chạm để thử lại')}
                </Text>
              </StatusPill>
            </Pressable>
          ) : heatmap.isPaused && (!heatmap.data || heatmap.isPlaceholderData) ? (
            <StatusPill>
              <Text className="text-label text-stone-700 dark:text-stone-300">
                {t('Không có mạng, chưa tải được khu vực này')}
              </Text>
            </StatusPill>
          ) : heatmap.data && heatmap.data.length === 0 ? (
            <StatusPill>
              <Text className="text-label text-stone-700 dark:text-stone-300">
                {t('Chưa đủ dữ liệu: chỉ hiện nơi có từ 3 tin trở lên')}
              </Text>
            </StatusPill>
          ) : null
        ) : isFetching ? (
          <StatusPill>
            <ActivityIndicator size="small" color={theme.spinner} />
            <Text className="text-label text-stone-700 dark:text-stone-300">
              {t('Đang tải tin…')}
            </Text>
          </StatusPill>
        ) : isError ? (
          <Pressable accessibilityRole="button" onPress={() => void refetch()}>
            <StatusPill>
              <Text className="text-label text-danger-700 dark:text-danger-300">
                {t('Chưa tải được tin · Chạm để thử lại')}
              </Text>
            </StatusPill>
          </Pressable>
        ) : isPaused && (!data || isPlaceholderData) ? (
          <StatusPill>
            <Text className="text-label text-stone-700 dark:text-stone-300">
              {t('Không có mạng, chưa tải được khu vực này')}
            </Text>
          </StatusPill>
        ) : data && items.length === 0 ? (
          <StatusPill>
            <Text className="text-label text-stone-700 dark:text-stone-300">
              {hasExtraFilter(filter)
                ? t('Không có tin nào khớp bộ lọc trong khu vực này')
                : t('Chưa có tin nào trong khu vực này')}
            </Text>
          </StatusPill>
        ) : null}
      </View>

      <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0 gap-3 p-4">
        <View pointerEvents="box-none" className="items-end">
          <IconButton
            icon="locate"
            label={t('Về vị trí của tôi')}
            variant="floating"
            onPress={() => void locate()}
          />
        </View>
        {heat ? <HourPicker hour={hour} onChange={setHour} /> : null}
        {selected ? (
          <View className="rounded-lg bg-stone-50 px-3 shadow-md shadow-stone-900/20 dark:bg-stone-950">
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
      className="mx-3 flex-row items-center gap-2 rounded-lg bg-white px-4 py-2 shadow-md shadow-stone-900/15 dark:bg-stone-900"
    >
      {children}
    </View>
  );
}
