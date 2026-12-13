import { useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button, Icon, IconButton, useThemeColors } from '@/components/ui';
import { t } from '@/i18n';
import type { GeoPoint } from '@/types/api';

import { usePlaceSearch } from '../hooks/use-place-search';
import { formatDistance } from '../utils/format-distance';
import { mergePlaces } from '../utils/merge-places';

const MIN_CHARS = 2;
const MAX_CHARS = 100;

type Props = {
  /** Giữa bản đồ đang xem, để xếp kết quả gần trước. */
  center: () => GeoPoint;
  onPick: (point: GeoPoint) => void;
};

/**
 * Ô tìm địa chỉ nổi trên bản đồ. Chỉ tìm khi bấm nút tìm trên bàn phím; chạm một kết quả thì danh sách đóng lại và
 * bản đồ bay tới đó.
 */
export function PlaceSearch({ center, onPick }: Props) {
  const theme = useThemeColors();
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState<{ text: string; from: GeoPoint } | null>(null);
  const search = usePlaceSearch(query?.text ?? null);
  const places = query && search.data ? mergePlaces(search.data, query.from) : [];

  const submit = () => {
    const text = draft.trim();
    if (text.length < MIN_CHARS) return;
    setQuery({ text, from: center() });
    if (search.isError && text === query?.text) void search.refetch(); // bấm tìm lại đúng câu vừa lỗi
  };

  return (
    <View className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-md shadow-stone-900/15 dark:border-stone-700 dark:bg-stone-900">
      <View className="min-h-touch flex-row items-center pl-3">
        <Icon name="search" size={20} color={theme.muted} />
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={submit}
          returnKeyType="search"
          maxLength={MAX_CHARS}
          accessibilityLabel={t('Tìm địa chỉ trên bản đồ')}
          placeholder={t('Tìm địa chỉ trên bản đồ')}
          placeholderTextColor={theme.placeholder}
          cursorColor={theme.spinner}
          selectionColor={theme.spinner}
          className="flex-1 px-3 py-2 text-body text-stone-900 dark:text-stone-100"
        />
        {draft || query ? (
          <IconButton
            icon="x"
            label={t('Xóa ô tìm địa chỉ')}
            onPress={() => {
              setDraft('');
              setQuery(null);
            }}
          />
        ) : null}
      </View>

      {query ? (
        <View
          accessibilityLiveRegion="polite"
          className="border-t border-stone-200 dark:border-stone-700"
        >
          {search.isFetching ? (
            <View className="flex-row items-center gap-3 p-4">
              <ActivityIndicator size="small" color={theme.spinner} />
              <Text className="text-label text-stone-700 dark:text-stone-300">
                {t('Đang tìm địa chỉ…')}
              </Text>
            </View>
          ) : search.isError ? (
            <View className="gap-2 p-4">
              <Text className="text-label text-danger-700 dark:text-danger-300">
                {t('Chưa tìm được địa chỉ. Kiểm tra mạng rồi thử lại.')}
              </Text>
              <Button
                title={t('Thử lại')}
                variant="secondary"
                onPress={() => void search.refetch()}
              />
            </View>
          ) : places.length === 0 ? (
            <Text className="p-4 text-label text-stone-700 dark:text-stone-300">
              {t('Không tìm thấy địa chỉ này. Thử thêm số nhà, tên đường hoặc quận.')}
            </Text>
          ) : (
            <ScrollView className="max-h-64" keyboardShouldPersistTaps="handled">
              {places.map((p) => {
                const away = t('Cách tâm bản đồ {0}', formatDistance(p.distance));
                return (
                  <Pressable
                    key={`${p.lat},${p.lng}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${p.address}. ${away}`}
                    onPress={() => {
                      Keyboard.dismiss();
                      setQuery(null);
                      onPick({ lat: p.lat, lng: p.lng });
                    }}
                    className="min-h-touch justify-center gap-0.5 px-4 py-2.5 active:bg-stone-100 dark:active:bg-stone-800"
                  >
                    <Text
                      numberOfLines={2}
                      className="text-body text-stone-900 dark:text-stone-100"
                    >
                      {p.address}
                    </Text>
                    <Text className="text-caption text-stone-500 dark:text-stone-400">{away}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      ) : null}
    </View>
  );
}
