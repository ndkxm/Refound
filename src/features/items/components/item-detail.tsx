import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Icon, IconButton, type IconName, useThemeColors } from '@/components/ui';
import { t, trUserText } from '@/i18n';
import { formatDateTime, formatRelative } from '@/lib/format-time';
import type { ItemDetail, ItemOwner } from '@/types/api';
import { router } from 'expo-router';

import { useCategoryName, useItemSecret } from '../hooks/use-items';
import { formatDistance } from '../utils/format-distance';
import { ImageGallery } from './image-gallery';
import { MiniMap } from './mini-map';
import { OwnerActions } from './owner-actions';
import { StatusBadge, TypeBadge } from './type-badge';

// Ô làm tròn 3 chữ số thập phân ~110 m (02 §2.3): vẽ vòng ~80 m quanh vị trí công khai của tin nhặt được.
const PUBLIC_AREA_M = 80;

const isOwner = (item: ItemDetail): item is ItemOwner => 'exactLocation' in item;

export function ItemDetailView({ item }: { item: ItemDetail }) {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const categoryName = useCategoryName();
  const owner = isOwner(item);
  const point = owner ? item.exactLocation : item.publicLocation;
  const area = item.type === 'lost' ? item.radiusM : owner ? null : PUBLIC_AREA_M;

  const where =
    item.type === 'lost'
      ? t('Trong bán kính {0} quanh điểm này', formatDistance(item.radiusM ?? 0))
      : owner
        ? t('Vị trí chính xác, chỉ bạn thấy. Người khác thấy khu vực gần đúng.')
        : t('Khu vực gần đúng (sai số khoảng 100 m) để bảo vệ người nhặt.');

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View className="bg-stone-200 dark:bg-stone-900" style={{ paddingTop: insets.top }}>
          <ImageGallery images={item.images} type={item.type} sensitive={item.sensitive} />
        </View>

        <View className="gap-6 px-5 pt-5">
          <View className="gap-3">
            <View className="flex-row flex-wrap items-center gap-2">
              <TypeBadge type={item.type} />
              {item.status !== 'open' ? <StatusBadge status={item.status} /> : null}
              {owner ? (
                <Text className="text-caption font-medium text-stone-500 dark:text-stone-400">
                  {t('· Tin của bạn')}
                </Text>
              ) : null}
            </View>
            <Text
              accessibilityRole="header"
              className="font-serif text-display text-stone-900 dark:text-stone-50"
            >
              {categoryName(item.category)}
            </Text>
            {item.idHint ? (
              <Text
                accessibilityLabel={t('Họ tên trên thẻ, đã che: {0}', item.idHint)}
                className="text-body font-medium text-stone-700 dark:text-stone-300"
              >
                {item.idHint}
              </Text>
            ) : null}
            <Text className="text-body text-stone-700 dark:text-stone-300">{item.description}</Text>
          </View>

          {item.sensitive && !owner ? (
            <Note
              icon="lock"
              text={
                item.publicImages
                  ? t('Tin giấy tờ, thẻ: ảnh đã được người đăng tô che thông tin cá nhân.')
                  : t(
                      'Tin giấy tờ, thẻ: ảnh chỉ người đăng xem được, để tránh lộ thông tin cá nhân.',
                    )
              }
            />
          ) : null}

          <View className="border-y border-stone-300 dark:border-stone-700">
            <InfoRow
              icon="clock"
              title={item.type === 'found' ? t('Nhặt được lúc') : t('Mất khoảng lúc')}
              value={`${formatDateTime(item.happenedAt)} · ${formatRelative(item.happenedAt)}`}
            />
            <View className="h-px bg-stone-200 dark:bg-stone-800" />
            <InfoRow icon="map-pin" title={t('Ở đâu')} value={where} />
          </View>

          <MiniMap point={point} type={item.type} radiusM={area} />

          {owner && item.type === 'found' ? <SecretCard id={item.id} /> : null}

          {!owner && item.type === 'found' && item.status === 'open' ? (
            <Button
              title={t('Đây là đồ của tôi')}
              onPress={() => router.push(`/items/${item.id}/claim`)}
            />
          ) : null}

          {owner && item.status === 'open' ? (
            <Button
              title={t('Xem món có thể khớp')}
              variant="secondary"
              onPress={() => router.push(`/items/${item.id}/matches`)}
            />
          ) : null}

          {!owner && item.type === 'lost' && item.status === 'open' ? (
            <Button
              title={t('Tôi nhặt được món này')}
              onPress={() => router.push(`/items/${item.id}/report`)}
            />
          ) : null}

          {owner ? <OwnerActions item={item} /> : null}

          {!owner ? (
            <Button
              title={t('Báo cáo tin vi phạm')}
              variant="ghost-danger"
              onPress={() => router.push(`/items/${item.id}/flag`)}
            />
          ) : null}

          {owner ? (
            <Text className="text-caption text-stone-500 dark:text-stone-400">
              {t('Đăng lúc {0}', formatDateTime(item.createdAt))}
              {item.embeddingStatus === 'pending' ? t(' · Đang chuẩn bị đối chiếu') : ''}
            </Text>
          ) : null}
        </View>
      </ScrollView>

      <View className="absolute left-3" style={{ top: insets.top + 8 }}>
        <IconButton
          icon="chevron-left"
          label={t('Quay lại')}
          variant="floating"
          color={theme.text}
          onPress={() => router.back()}
        />
      </View>
    </View>
  );
}

function InfoRow({ icon, title, value }: { icon: IconName; title: string; value: string }) {
  const theme = useThemeColors();
  return (
    <View accessible className="flex-row gap-3 py-4">
      <Icon name={icon} size={20} color={theme.muted} />
      <View className="flex-1 gap-0.5">
        <Text className="text-label text-stone-500 dark:text-stone-400">{title}</Text>
        <Text className="text-body text-stone-900 dark:text-stone-100">{value}</Text>
      </View>
    </View>
  );
}

function Note({ icon, text }: { icon: IconName; text: string }) {
  const theme = useThemeColors();
  return (
    <View className="flex-row gap-3 rounded-2xl bg-stone-200/60 p-4 dark:bg-stone-900">
      <Icon name={icon} size={18} color={theme.muted} />
      <Text className="flex-1 text-label text-stone-700 dark:text-stone-300">{text}</Text>
    </View>
  );
}

/** Câu hỏi kín và đáp án của tin nhặt được: chỉ tác giả thấy, để tự so với câu trả lời của người nhận (ADR-17). */
function SecretCard({ id }: { id: string }) {
  const theme = useThemeColors();
  const secret = useItemSecret(id, true);
  return (
    <View className="gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-900 dark:bg-brand-950">
      <View className="flex-row items-center gap-2">
        <Icon name="lock" size={16} color={theme.found} />
        <Text className="text-label font-semibold text-brand-800 dark:text-brand-200">
          {t('Câu hỏi xác minh · chỉ bạn thấy')}
        </Text>
      </View>
      {secret.isPending ? (
        <ActivityIndicator color={theme.spinner} />
      ) : secret.isError ? (
        <Text className="text-label text-danger-700 dark:text-danger-300">
          {secret.error.message}
        </Text>
      ) : (
        <View className="gap-2">
          <Text className="text-body font-medium text-stone-900 dark:text-stone-100">
            {trUserText(secret.data.question)}
          </Text>
          <Text className="text-body text-stone-700 dark:text-stone-300">
            {t('Đáp án:')} <Text className="font-semibold">{trUserText(secret.data.answer)}</Text>
          </Text>
        </View>
      )}
    </View>
  );
}
