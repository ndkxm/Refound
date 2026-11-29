import {
  Camera,
  GeoJSONSource,
  Layer,
  Map as MapView,
  Marker,
} from '@maplibre/maplibre-react-native';
import { View } from 'react-native';

import { useThemeColors } from '@/components/ui';
import { MAP_STYLE_URL, toLngLat } from '@/lib/map';
import type { GeoPoint, ItemType } from '@/types/api';

import { circlePolygon } from '../utils/circle-polygon';
import { ItemPin } from './item-pin';

type Props = {
  point: GeoPoint;
  type: ItemType;
  /** Vẽ vòng tròn khu vực (tin mất: bán kính người đăng chọn; tin nhặt công khai: ô làm tròn ~100 m). */
  radiusM?: number | null;
  height?: number;
};

/** Bản đồ nhỏ chỉ để xem, không kéo/phóng được (tránh tranh cử chỉ với màn cuộn bên ngoài). */
export function MiniMap({ point, type, radiusM, height = 168 }: Props) {
  const theme = useThemeColors();
  const color = type === 'found' ? theme.found : theme.lost;
  // Bán kính càng lớn thì lùi xa hơn để thấy trọn vòng tròn.
  const zoom = radiusM && radiusM > 300 ? (radiusM > 1000 ? 13 : 14.2) : 16;

  return (
    <View
      style={{ height }}
      className="overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <MapView
        style={{ flex: 1 }}
        mapStyle={MAP_STYLE_URL}
        dragPan={false}
        touchZoom={false}
        touchRotate={false}
        touchPitch={false}
        compass={false}
        logo={false}
        attributionPosition={{ bottom: 4, right: 4 }}
      >
        <Camera initialViewState={{ center: toLngLat(point), zoom }} />
        {radiusM ? (
          <GeoJSONSource id="area" data={circlePolygon(point, radiusM)}>
            <Layer id="area-fill" type="fill" style={{ fillColor: color, fillOpacity: 0.14 }} />
            <Layer
              id="area-line"
              type="line"
              style={{ lineColor: color, lineWidth: 1.5, lineOpacity: 0.7 }}
            />
          </GeoJSONSource>
        ) : null}
        <Marker lngLat={toLngLat(point)} anchor="center">
          <ItemPin type={type} />
        </Marker>
      </MapView>
    </View>
  );
}
