import { router } from 'expo-router';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';

import { Button, EmptyState, ErrorState, LoadingState, useThemeColors } from '@/components/ui';
import type { GeoPoint, ItemType } from '@/types/api';

import { useItemFeed } from '../hooks/use-items';
import { ItemRow } from './item-row';

type Props = { type: ItemType | undefined; me: GeoPoint | null; topInset: number };

/** Danh sách tin đang mở mới nhất, kéo xuống để tải lại, cuộn tới cuối để tải thêm. */
export function ItemFeed({ type, me, topInset }: Props) {
  const theme = useThemeColors();
  const feed = useItemFeed(type);
  const items = feed.data?.pages.flatMap((p) => p.items) ?? [];

  if (feed.isPending)
    return (
      <View className="flex-1" style={{ paddingTop: topInset }}>
        <LoadingState />
      </View>
    );
  // Có dữ liệu cũ (kể cả bản lưu trên máy khi mất mạng) thì vẫn hiện, không thay bằng màn lỗi (NFR-08).
  if (feed.isError && !feed.data)
    return (
      <View className="flex-1" style={{ paddingTop: topInset }}>
        <ErrorState message={feed.error.message} onRetry={() => void feed.refetch()} />
      </View>
    );

  return (
    <FlatList
      data={items}
      keyExtractor={(i) => i.id}
      renderItem={({ item }) => <ItemRow item={item} from={me} />}
      contentContainerStyle={{
        paddingTop: topInset + 8,
        paddingHorizontal: 16,
        paddingBottom: 24,
        gap: 10,
        flexGrow: 1,
      }}
      refreshControl={
        <RefreshControl
          refreshing={feed.isRefetching && !feed.isFetchingNextPage}
          onRefresh={() => void feed.refetch()}
          progressViewOffset={topInset}
          colors={[theme.spinner]}
        />
      }
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (feed.hasNextPage && !feed.isFetchingNextPage) void feed.fetchNextPage();
      }}
      ListFooterComponent={
        feed.isFetchingNextPage ? (
          <ActivityIndicator style={{ paddingVertical: 16 }} color={theme.spinner} />
        ) : undefined
      }
      ListEmptyComponent={
        <EmptyState
          title="Chưa có tin nào"
          hint={
            type === 'lost'
              ? 'Chưa ai báo mất đồ. Hy vọng sẽ luôn như vậy.'
              : 'Nhặt được gì trong trường? Đăng lên để chủ nhân tìm thấy.'
          }
          icon="inbox"
          action={
            <Button title="Đăng tin" variant="secondary" onPress={() => router.push('/post')} />
          }
        />
      }
    />
  );
}
