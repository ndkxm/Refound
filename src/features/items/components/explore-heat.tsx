import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { ScrollView, Text, View } from 'react-native';

import { Chip, useThemeColors } from '@/components/ui';
import { t } from '@/i18n';

import { hourLabel } from '../utils/heat-features';

const HOURS: (number | null)[] = [null, ...Array.from({ length: 24 }, (_, h) => h)];

/** Lớp nhiệt đặt trong `<Map>`; `data` lấy từ `heatFeatures` (đã có trọng số theo số tin). */
export function HeatLayer({ data }: { data: GeoJSON.FeatureCollection }) {
  const theme = useThemeColors();
  return (
    <GeoJSONSource id="heat" data={data}>
      <Layer
        id="heat-layer"
        type="heatmap"
        style={{
          heatmapWeight: ['get', 'weight'],
          // Ô 100 m: bán kính theo zoom để vệt nhiệt phủ khoảng một ô ở mọi mức zoom thường dùng.
          heatmapRadius: ['interpolate', ['linear'], ['zoom'], 13, 12, 15, 30, 18, 90],
          heatmapIntensity: ['interpolate', ['linear'], ['zoom'], 13, 0.8, 18, 1.4],
          heatmapColor: [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0,
            'rgba(0,0,0,0)',
            0.2,
            theme.heatLow,
            0.45,
            theme.heatMid,
            0.75,
            theme.heatHigh,
            1,
            theme.heatMax,
          ],
          heatmapOpacity: 0.8,
        }}
      />
    </GeoJSONSource>
  );
}

/** Chọn khung giờ trong ngày (giờ Việt Nam) cho bản đồ nhiệt, kèm chú giải màu. */
export function HourPicker({
  hour,
  onChange,
}: {
  hour: number | null;
  onChange: (hour: number | null) => void;
}) {
  const theme = useThemeColors();
  return (
    <View className="gap-3 rounded-2xl bg-white py-3 shadow-lg shadow-stone-900/25 dark:bg-stone-900">
      <View className="flex-row items-center justify-between px-4">
        <Text className="text-label font-semibold text-stone-900 dark:text-stone-100">
          {t('Nơi hay mất đồ')}
        </Text>
        <View className="flex-row items-center gap-1.5">
          <Text className="text-caption text-stone-500 dark:text-stone-400">{t('Ít')}</Text>
          {[theme.heatLow, theme.heatMid, theme.heatHigh, theme.heatMax].map((c) => (
            <View key={c} className="h-2.5 w-5 rounded-sm" style={{ backgroundColor: c }} />
          ))}
          <Text className="text-caption text-stone-500 dark:text-stone-400">{t('Nhiều')}</Text>
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2 px-4"
        accessibilityRole="radiogroup"
        accessibilityLabel={t('Khung giờ')}
      >
        {HOURS.map((h) => (
          <Chip
            key={h ?? 'all'}
            label={hourLabel(h)}
            selected={h === hour}
            onPress={() => onChange(h)}
          />
        ))}
      </ScrollView>
    </View>
  );
}
