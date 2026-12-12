import { router, useLocalSearchParams } from 'expo-router';
import { Alert, RefreshControl, ScrollView, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { Button, Card, Header, Screen, SectionLabel, useThemeColors } from '@/components/ui';
import { MiniMap } from '@/features/items/components/mini-map';
import { useDeleteTag, useTag } from '@/features/tags/hooks/use-tags';
import { tagQr } from '@/features/tags/utils/tag-qr';
import { t } from '@/i18n';
import { formatDateTime } from '@/lib/format-time';
import type { TagDetail } from '@/types/api';

/** Chi tiết nhãn: QR để in, lời nhắn của người đã quét (kèm vị trí nếu họ gửi), gỡ nhãn. */
export default function TagDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tag = useTag(id);

  return (
    <>
      <Header title={tag.data?.label ?? t('Nhãn QR')} />
      <Screen
        edges={['bottom']}
        loading={tag.isPending}
        error={tag.data ? null : tag.error}
        onRetry={() => void tag.refetch()}
      >
        {tag.data ? (
          <Detail
            tag={tag.data}
            refreshing={tag.isRefetching}
            onRefresh={() => void tag.refetch()}
          />
        ) : null}
      </Screen>
    </>
  );
}

function Detail({
  tag,
  refreshing,
  onRefresh,
}: {
  tag: TagDetail;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const theme = useThemeColors();
  const remove = useDeleteTag();

  const confirmDelete = () =>
    Alert.alert(
      t('Gỡ nhãn này?'),
      t('Nhãn đã in sẽ không dùng được nữa, lời nhắn cũ cũng bị xóa. Không hoàn tác được.'),
      [
        { text: t('Hủy'), style: 'cancel' },
        {
          text: t('Gỡ nhãn'),
          style: 'destructive',
          onPress: () =>
            remove.mutate(tag.id, {
              onSuccess: () => router.back(),
              onError: (e) => Alert.alert(t('Chưa gỡ được nhãn'), e.message),
            }),
        },
      ],
    );

  return (
    <ScrollView
      contentContainerClassName="gap-6 p-4 pb-8"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.spinner]} />
      }
    >
      <View className="items-center gap-4">
        {/* Nền trắng cả ở chế độ tối: QR cần tương phản để in và quét. */}
        <View
          className="items-center gap-3 rounded-3xl bg-white p-6"
          accessible
          accessibilityLabel={t('Mã QR của nhãn {0}', tag.label)}
        >
          <QRCode value={tagQr(tag.code)} size={220} />
          <Text className="text-label font-semibold text-stone-900">
            {t('Nhặt được? Quét để báo chủ · Refound')}
          </Text>
        </View>
        <Text className="text-center text-body text-stone-600 dark:text-stone-400">
          {t(
            'Chụp màn hình rồi in, dán lên {0}. Người nhặt quét bằng app Refound hoặc camera điện thoại.',
            tag.label.toLowerCase(),
          )}
        </Text>
      </View>

      <View className="gap-3">
        <SectionLabel>{t('Lời nhắn từ người nhặt')}</SectionLabel>
        {tag.scans.length === 0 ? (
          <Text className="text-body text-stone-500 dark:text-stone-400">
            {t('Chưa ai quét nhãn này. Khi có người quét, bạn sẽ nhận được thông báo.')}
          </Text>
        ) : (
          tag.scans.map((s) => (
            <Card key={s.id} className="gap-3">
              <Text className="text-body text-stone-900 dark:text-stone-100">{s.message}</Text>
              <Text className="text-label text-stone-500 dark:text-stone-400">
                {formatDateTime(s.createdAt)}
                {s.location ? t(' · vị trí lúc quét') : t(' · không gửi vị trí')}
              </Text>
              {s.location ? <MiniMap point={s.location} type="found" height={140} /> : null}
              <Button
                title={t('Trò chuyện với người nhặt')}
                variant="secondary"
                onPress={() => router.push(`/tags/scans/${s.id}`)}
              />
            </Card>
          ))
        )}
      </View>

      <Button
        title={t('Gỡ nhãn')}
        variant="secondary"
        loading={remove.isPending}
        onPress={confirmDelete}
      />
    </ScrollView>
  );
}
