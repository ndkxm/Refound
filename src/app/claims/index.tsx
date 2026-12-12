import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from 'react-native';

import { Header, Screen, Segmented, useThemeColors } from '@/components/ui';
import { ItemRow } from '@/features/items/components/item-row';
import { useClaimList } from '@/features/claims/hooks/use-claims';
import { claimStatusLabel } from '@/features/claims/utils/claim-actions';
import { t } from '@/i18n';

type Role = 'claimant' | 'finder';

/** Yêu cầu nhận đồ của tôi: tôi gửi, hoặc người khác gửi trên đồ tôi nhặt được (FR-CLAIM-06). */
export default function ClaimsScreen() {
  const theme = useThemeColors();
  const [role, setRole] = useState<Role>('claimant');
  const claims = useClaimList(role);
  const rows = claims.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <>
      <Header title={t('Yêu cầu nhận đồ')} />
      <View className="bg-stone-50 px-4 pb-2 pt-1 dark:bg-stone-950">
        <Segmented
          label={t('Loại yêu cầu')}
          value={role}
          onChange={setRole}
          options={[
            { value: 'claimant', label: t('Tôi gửi') },
            { value: 'finder', label: t('Trên đồ tôi nhặt') },
          ]}
        />
      </View>
      <Screen
        edges={['bottom']}
        loading={claims.isPending}
        error={claims.error}
        onRetry={() => void claims.refetch()}
        empty={rows.length === 0}
        emptyTitle={role === 'claimant' ? t('Bạn chưa gửi yêu cầu nào') : t('Chưa ai gửi yêu cầu')}
        emptyHint={
          role === 'claimant'
            ? t('Thấy đồ của mình trong tin nhặt được thì bấm "Đây là đồ của tôi".')
            : t('Khi có người nói món bạn nhặt được là của họ, yêu cầu hiện ở đây.')
        }
      >
        <FlatList
          data={rows}
          keyExtractor={(c) => c.id}
          contentContainerClassName="gap-4 p-4"
          renderItem={({ item: c }) => (
            <View className="gap-1.5">
              <Text className="px-1 text-label font-semibold text-stone-700 dark:text-stone-300">
                {t(claimStatusLabel[c.status])}
              </Text>
              <ItemRow
                item={c.item}
                pressHint={t('Mở yêu cầu nhận đồ')}
                onPress={() => router.push({ pathname: '/claims/[id]', params: { id: c.id } })}
              />
            </View>
          )}
          refreshControl={
            <RefreshControl
              refreshing={claims.isRefetching && !claims.isFetchingNextPage}
              onRefresh={() => void claims.refetch()}
              colors={[theme.spinner]}
            />
          }
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (claims.hasNextPage && !claims.isFetchingNextPage) void claims.fetchNextPage();
          }}
          ListFooterComponent={
            claims.isFetchingNextPage ? <ActivityIndicator color={theme.spinner} /> : undefined
          }
        />
      </Screen>
    </>
  );
}
