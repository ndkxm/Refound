import { useLocalSearchParams } from 'expo-router';
import { Alert, FlatList, RefreshControl, View } from 'react-native';

import { Button, Header, Screen } from '@/components/ui';
import { SearchResult } from '@/features/matching/components/search-result';
import { useDismissMatch, useMatches } from '@/features/matching/hooks/use-matches';

/** Món có thể khớp với tin của mình (FR-MATCH-03, 04 §4.4); server đối chiếu nền sau khi đăng. */
export default function MatchesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const matches = useMatches(id);
  const dismiss = useDismissMatch(id);

  const confirmDismiss = (matchId: string) =>
    Alert.alert('Ẩn món này?', 'Món này sẽ không hiện trong danh sách khớp của cả hai bên nữa.', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Không phải đồ này',
        onPress: () =>
          dismiss.mutate(matchId, {
            onError: (e) => Alert.alert('Chưa ẩn được', e.message),
          }),
      },
    ]);

  return (
    <>
      <Header title="Món có thể khớp" />
      <Screen
        edges={['bottom']}
        loading={matches.isPending}
        error={matches.error}
        onRetry={() => void matches.refetch()}
        empty={matches.data?.length === 0}
        emptyIcon="search"
        emptyTitle="Chưa có món nào khớp"
        emptyHint="Hệ thống tự đối chiếu mỗi khi có tin mới và báo cho bạn khi thấy món giống."
      >
        <FlatList
          data={matches.data}
          keyExtractor={(m) => m.matchId}
          contentContainerClassName="gap-5 p-4"
          refreshControl={
            <RefreshControl
              refreshing={matches.isRefetching}
              onRefresh={() => void matches.refetch()}
            />
          }
          renderItem={({ item: m }) => (
            <View className="gap-2">
              <SearchResult result={{ item: m.otherItem, score: m.score, reasons: m.reasons }} />
              <View className="flex-row justify-end">
                <Button
                  title="Không phải đồ này"
                  variant="ghost"
                  disabled={dismiss.isPending}
                  onPress={() => confirmDismiss(m.matchId)}
                />
              </View>
            </View>
          )}
        />
      </Screen>
    </>
  );
}
