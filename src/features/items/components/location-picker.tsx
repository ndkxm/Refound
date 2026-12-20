import {
  Camera,
  type CameraRef,
  Map as MapView,
  type ViewStateChangeEvent,
} from '@maplibre/maplibre-react-native';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Text, View, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Header, IconButton } from '@/components/ui';
import { t } from '@/i18n';
import { DEFAULT_CENTER, MAP_STYLE_URL, toLngLat } from '@/lib/map';
import { useDraftStore } from '@/stores/draft-store';
import { useSearchLocation } from '@/stores/search-location-store';
import type { GeoPoint, ItemType } from '@/types/api';

import { useCurrentLocation } from '../hooks/use-location';
import { ItemPin } from './item-pin';
import { PlaceSearch } from './place-search';

/**
 * Kéo bản đồ cho ghim giữa màn trùng chỗ nhặt/mất đồ. Kết quả ghi vào bản nháp của form, hoặc vào chỗ tìm kiếm
 * ({@code forSearch}) để không ghi đè vị trí trong bản nháp đăng tin.
 */
export function LocationPicker({
  type,
  forSearch = false,
}: {
  type: ItemType;
  forSearch?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraRef>(null);
  const saved = forSearch
    ? useSearchLocation.getState().point
    : useDraftStore.getState().get(type).location;
  const { point: me, locate } = useCurrentLocation();
  const [center, setCenter] = useState<GeoPoint>(saved ?? DEFAULT_CENTER);
  const moved = useRef(!!saved);

  // Chưa chọn lần nào thì đưa ghim tới vị trí hiện tại ngay khi có.
  useEffect(() => {
    if (me && !moved.current) {
      moved.current = true;
      camera.current?.easeTo({ center: toLngLat(me), zoom: 17, duration: 500 });
    }
  }, [me]);

  const onRegion = (e: NativeSyntheticEvent<ViewStateChangeEvent>) => {
    const [lng, lat] = e.nativeEvent.center;
    setCenter({ lat, lng });
  };

  const confirm = () => {
    if (forSearch) useSearchLocation.getState().set(center);
    else useDraftStore.getState().save(type, { location: center });
    router.back();
  };

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      <Header title={type === 'found' ? t('Nơi nhặt được') : t('Nơi có thể đã mất')} />
      <View className="flex-1">
        <MapView
          style={{ flex: 1 }}
          mapStyle={MAP_STYLE_URL}
          compass={false}
          logo={false}
          touchPitch={false}
          touchRotate={false}
          attributionPosition={{ bottom: 8, left: 8 }}
          onRegionIsChanging={onRegion}
          onRegionDidChange={onRegion}
        >
          <Camera ref={camera} initialViewState={{ center: toLngLat(center), zoom: 17 }} />
        </MapView>

        {/* Ghim cố định giữa bản đồ; nhích lên nửa chiều cao để mũi ghim chỉ đúng tâm. */}
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <View className="items-center" style={{ transform: [{ translateY: -26 }] }}>
            <ItemPin type={type} selected />
            <View className="h-3 w-0.5 bg-stone-900 dark:bg-stone-100" />
          </View>
        </View>

        <View className="absolute inset-x-3 top-3">
          <PlaceSearch
            center={() => center}
            onPick={(p) => {
              moved.current = true; // vị trí của mình tới sau thì không kéo ghim đi chỗ khác
              camera.current?.easeTo({ center: toLngLat(p), zoom: 17, duration: 500 });
            }}
          />
        </View>

        <View className="absolute bottom-4 right-4">
          <IconButton
            icon="locate"
            label={t('Về vị trí của tôi')}
            variant="floating"
            onPress={() =>
              void (async () => {
                const p = me ?? (await locate());
                if (p) camera.current?.easeTo({ center: toLngLat(p), zoom: 17, duration: 400 });
              })()
            }
          />
        </View>
      </View>

      <View
        className="gap-3 border-t border-stone-200 bg-white px-5 pt-4 dark:border-stone-800 dark:bg-stone-900"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <Text className="text-label text-stone-600 dark:text-stone-400">
          {t('Kéo bản đồ để đặt ghim vào đúng chỗ.')}
          {type === 'found' ? t(' Người khác chỉ thấy khu vực gần đúng.') : ''}
        </Text>
        <Button title={t('Dùng vị trí này')} size="lg" onPress={confirm} />
      </View>
    </View>
  );
}
