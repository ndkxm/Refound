import { router, useLocalSearchParams } from 'expo-router';
import { Alert, FlatList, Text } from 'react-native';

import { Button, Header, Screen } from '@/components/ui';
import { ItemRow } from '@/features/items/components/item-row';
import { useMyItems } from '@/features/items/hooks/use-items';
import { useReportFound } from '@/features/matching/hooks/use-matches';
import { t } from '@/i18n';

/**
 * "Tôi nhặt được món này" (FR-MATCH-06): chọn tin nhặt được của mình để báo cho chủ tin mất. Chủ vẫn phải gửi yêu
 * cầu nhận và trả lời câu hỏi kín (BR-14).
 */
export default function ReportFoundScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const mine = useMyItems();
  const report = useReportFound(id);
  const found = (mine.data?.pages ?? [])
    .flatMap((p) => p.items)
    .filter((i) => i.type === 'found' && i.status === 'open')
    .map((i) => ({ ...i, thumbUrl: i.images[0]?.thumbUrl ?? null }));

  const send = (foundItemId: string) =>
    report.mutate(foundItemId, {
      onSuccess: () => {
        Alert.alert(
          t('Đã báo cho chủ đồ'),
          t('Họ sẽ gửi yêu cầu nhận và trả lời câu hỏi kín của bạn.'),
        );
        router.back();
      },
      onError: (e) => Alert.alert(t('Chưa báo được'), e.message),
    });

  return (
    <>
      <Header title={t('Tôi nhặt được món này')} />
      <Screen
        edges={['bottom']}
        loading={mine.isPending}
        error={mine.error}
        onRetry={() => void mine.refetch()}
        empty={found.length === 0}
        emptyIcon="inbox"
        emptyTitle={t('Bạn chưa có tin nhặt được nào đang mở')}
        emptyHint={t('Đăng món bạn nhặt được trước, kèm câu hỏi kín, rồi quay lại báo cho chủ đồ.')}
        emptyAction={
          <Button
            title={t('Đăng tin nhặt được')}
            onPress={() => router.push({ pathname: '/items/new', params: { type: 'found' } })}
          />
        }
      >
        <FlatList
          data={found}
          keyExtractor={(i) => i.id}
          contentContainerClassName="gap-3 p-4"
          ListHeaderComponent={
            <Text className="pb-1 text-label text-stone-500 dark:text-stone-400">
              {t('Chọn tin nhặt được của bạn để gắn vào tin mất này.')}
            </Text>
          }
          renderItem={({ item }) => (
            <ItemRow
              item={item}
              pressHint={t('Gắn tin này và báo cho chủ đồ')}
              onPress={() =>
                Alert.alert(
                  t('Báo cho chủ đồ?'),
                  t('Chủ tin mất sẽ nhận thông báo kèm tin này của bạn.'),
                  [
                    { text: t('Hủy'), style: 'cancel' },
                    { text: t('Báo'), onPress: () => !report.isPending && send(item.id) },
                  ],
                )
              }
            />
          )}
        />
      </Screen>
    </>
  );
}
