import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Icon, useThemeColors } from '@/components/ui';
import { t } from '@/i18n';
import { formatRelative } from '@/lib/format-time';
import type { GeoPoint, ItemStatus, ItemType } from '@/types/api';

import { useCategoryName } from '../hooks/use-items';
import { distanceMeters, formatDistance } from '../utils/format-distance';
import { ItemThumb } from './item-thumb';
import { StatusBadge, TypeBadge } from './type-badge';

export type ItemRowData = {
  id: string;
  type: ItemType;
  status: ItemStatus;
  category: string;
  sensitive: boolean;
  description: string;
  happenedAt: string;
  publicLocation: GeoPoint;
  thumbUrl: string | null;
  /** Gợi ý họ tên đã che của tin giấy tờ (13.3). */
  idHint?: string | null;
};

type Props = {
  item: ItemRowData;
  /** Vị trí người xem, để hiện "cách 350 m". */
  from?: GeoPoint | null;
  showStatus?: boolean;
  /** Mặc định mở chi tiết tin; truyền vào khi dòng dùng để chọn tin. */
  onPress?: () => void;
  pressHint?: string;
};

/** Một dòng tin trong danh sách: ảnh, nhãn loại, danh mục, mô tả hai dòng, lúc nào, cách bao xa. */
export function ItemRow({ item, from, showStatus, onPress, pressHint }: Props) {
  const theme = useThemeColors();
  const categoryName = useCategoryName();
  const when = formatRelative(item.happenedAt);
  const distance = from ? formatDistance(distanceMeters(from, item.publicLocation)) : null;
  const name = item.idHint
    ? `${categoryName(item.category)} · ${item.idHint}`
    : categoryName(item.category);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.type === 'found' ? t('Nhặt được') : t('Bị mất')}: ${name}. ${item.description}. ${when}${distance ? t(', cách {0}', distance) : ''}`}
      accessibilityHint={pressHint ?? t('Mở chi tiết tin')}
      onPress={onPress ?? (() => router.push({ pathname: '/items/[id]', params: { id: item.id } }))}
      className="flex-row items-start gap-3.5 border-b border-stone-300 py-3 active:bg-stone-100 dark:border-stone-700 dark:active:bg-stone-800"
    >
      <ItemThumb url={item.thumbUrl} type={item.type} sensitive={item.sensitive} size={84} />
      <View className="flex-1 gap-1">
        <View className="flex-row flex-wrap items-center gap-2">
          <TypeBadge type={item.type} />
          {showStatus || item.status !== 'open' ? <StatusBadge status={item.status} /> : null}
        </View>
        <Text className="text-body font-semibold text-stone-900 dark:text-stone-100">{name}</Text>
        <Text numberOfLines={2} className="text-label text-stone-600 dark:text-stone-400">
          {item.description}
        </Text>
        <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
          <Meta icon="clock" text={when} color={theme.muted} />
          {distance ? <Meta icon="map-pin" text={distance} color={theme.muted} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

function Meta({ icon, text, color }: { icon: 'clock' | 'map-pin'; text: string; color: string }) {
  return (
    <View className="flex-row items-center gap-1">
      <Icon name={icon} size={14} color={color} />
      <Text className="text-caption text-stone-500 dark:text-stone-400">{text}</Text>
    </View>
  );
}
