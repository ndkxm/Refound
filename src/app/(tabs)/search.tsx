import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Button,
  Chip,
  EmptyState,
  ErrorState,
  Icon,
  Segmented,
  SectionLabel,
  TextField,
  useThemeColors,
} from '@/components/ui';
import { PhotoPicker } from '@/features/items/components/photo-picker';
import { useCurrentLocation } from '@/features/items/hooks/use-location';
import type { Photo } from '@/features/items/utils/item-form-schema';
import { SearchResult } from '@/features/matching/components/search-result';
import { useSearch } from '@/features/matching/hooks/use-search';
import { t } from '@/i18n';
import { useSearchLocation } from '@/stores/search-location-store';
import type { ItemType } from '@/types/api';

/** Giá trị là loại tin cần tìm: người mất đồ tìm trong tin "nhặt được" và ngược lại. */
const modes = (): { value: ItemType; label: string }[] => [
  { value: 'found', label: t('Tôi bị mất đồ') },
  { value: 'lost', label: t('Tôi nhặt được đồ') },
];

const MAX_TEXT = 500;
/** Khu vực mất quanh điểm đã chọn, bằng mức bán kính giữa của form đăng tin. */
const NEAR_RADIUS_M = 300;

/** Khu vực tìm: không giới hạn, quanh vị trí hiện tại, hoặc một điểm chọn trên bản đồ. */
type Place = 'any' | 'me' | 'map';

/** Tab "Tìm kiếm" (FR-MATCH-01): tìm bằng chữ và/hoặc một ảnh, kết quả xếp theo mức khớp. */
export default function Search() {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const [type, setType] = useState<ItemType>('found');
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [place, setPlace] = useState<Place>('any');
  const [locating, setLocating] = useState(false);
  const { point: me, locate } = useCurrentLocation();
  const picked = useSearchLocation((s) => s.point);
  const searchMutation = useSearch();

  const canSearch = text.trim().length > 0 || photos.length > 0;
  // Bỏ dở màn bản đồ khi chưa từng chọn thì chưa có điểm: coi như "Mọi nơi".
  const point = place === 'me' ? me : place === 'map' ? picked : null;

  const changeType = (t: ItemType) => {
    setType(t);
    searchMutation.reset();
  };

  const chooseMyLocation = async () => {
    // Đã có vị trí trong cache thì đổi ngay; trước đây lần nào cũng chờ GPS nên bấm nhanh thì chip không đổi.
    if (me) return setPlace('me');
    if (locating) return;
    setLocating(true);
    const p = await locate();
    setLocating(false);
    if (p) return setPlace('me');
    Alert.alert(t('Chưa lấy được vị trí'), t('Bật quyền vị trí cho Refound để tìm quanh chỗ bạn.'));
  };

  const pickOnMap = () => {
    setPlace('map');
    router.push({
      pathname: '/items/location',
      params: { type: type === 'found' ? 'lost' : 'found', for: 'search' },
    });
  };

  const submit = () => {
    const where = point
      ? { location: point, radiusM: type === 'found' ? NEAR_RADIUS_M : undefined }
      : {};
    searchMutation.mutate({
      params: { type, text: text.trim() || undefined, ...where },
      photo: photos[0] ?? null,
    });
  };

  const data = searchMutation.data;

  return (
    <KeyboardAwareScrollView
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
      className="flex-1 bg-stone-50 dark:bg-stone-950"
      contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 32 }}
    >
      <View className="gap-6 px-5">
        <View className="gap-2">
          <Text
            accessibilityRole="header"
            className="font-serif text-display text-stone-900 dark:text-stone-50"
          >
            {t('Tìm đồ')}
          </Text>
          <Text className="text-body text-stone-600 dark:text-stone-400">
            {t('Nhập đặc điểm dễ nhận ra hoặc chọn ảnh món đồ.')}
          </Text>
        </View>

        <Segmented
          label={t('Bạn đang tìm gì')}
          options={modes()}
          value={type}
          onChange={changeType}
        />

        <TextField
          testID="search-text"
          label={t('Mô tả')}
          placeholder={
            type === 'found'
              ? t('Ví dụ: ví da nâu, có thẻ sinh viên')
              : t('Ví dụ: tai nghe trắng, hộp sạc trầy')
          }
          value={text}
          onChangeText={setText}
          maxLength={MAX_TEXT}
          showCount
          multiline
          returnKeyType="search"
          submitBehavior="blurAndSubmit"
          onSubmitEditing={() => canSearch && submit()}
        />

        <View className="gap-3">
          <SectionLabel>{t('Ảnh (không bắt buộc)')}</SectionLabel>
          <PhotoPicker photos={photos} onChange={setPhotos} max={1} />
        </View>

        <View className="gap-3">
          <SectionLabel>
            {type === 'found' ? t('Nơi có thể đã mất') : t('Nơi nhặt được')}
          </SectionLabel>
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
            <Chip label={t('Mọi nơi')} selected={!point} onPress={() => setPlace('any')} />
            <Chip
              icon="locate"
              label={locating ? t('Đang lấy vị trí…') : t('Quanh chỗ tôi đứng')}
              selected={place === 'me' && !!me}
              disabled={locating}
              onPress={() => void chooseMyLocation()}
            />
            <Chip
              icon="map"
              label={place === 'map' && picked ? t('Đổi chỗ trên bản đồ') : t('Chọn trên bản đồ')}
              selected={place === 'map' && !!picked}
              onPress={pickOnMap}
            />
          </View>
        </View>

        <Button
          title={t('Tìm món đồ')}
          size="lg"
          icon={<Icon name="search" size={20} color={theme.onSolid} />}
          loading={searchMutation.isPending}
          disabled={!canSearch}
          onPress={submit}
          accessibilityHint={canSearch ? undefined : t('Nhập mô tả hoặc thêm ảnh trước')}
        />
      </View>

      <View className="mt-8 gap-5 px-5">
        {searchMutation.isError ? (
          <ErrorState
            message={searchMutation.error.message}
            onRetry={() =>
              searchMutation.variables && searchMutation.mutate(searchMutation.variables)
            }
          />
        ) : null}

        {data?.degraded ? (
          <View
            accessibilityRole="alert"
            className="flex-row gap-2.5 rounded-2xl bg-warn-100 p-3.5 dark:bg-warn-950"
          >
            <Icon name="alert" size={18} color={theme.text} />
            <Text className="flex-1 text-label text-warn-900 dark:text-warn-100">
              {t(
                'Tìm kiếm ảnh tạm thời không khả dụng. Kết quả dưới đây chỉ dựa trên từ khóa, vị trí và thời gian.',
              )}
            </Text>
          </View>
        ) : null}

        {data && data.results.length === 0 ? (
          <EmptyState
            icon="search"
            title={t('Chưa thấy tin nào khớp')}
            hint={
              type === 'found'
                ? t('Đăng tin bị mất để Refound tự báo khi có người nhặt được món giống.')
                : t('Đăng tin nhặt được để chủ đồ tìm thấy bạn.')
            }
            action={
              <Button
                title={type === 'found' ? t('Đăng tin bị mất') : t('Đăng tin nhặt được')}
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: '/items/new',
                    params: { type: type === 'found' ? 'lost' : 'found' },
                  })
                }
              />
            }
          />
        ) : null}

        {data?.results.length ? (
          <>
            <SectionLabel>{t('{0} tin có thể khớp', data.results.length)}</SectionLabel>
            {data.results.map((r) => (
              <SearchResult key={r.item.id} result={r} from={point ?? me} />
            ))}
          </>
        ) : null}
      </View>
    </KeyboardAwareScrollView>
  );
}
