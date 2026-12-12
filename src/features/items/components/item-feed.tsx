import { router } from 'expo-router';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';

import { Button, EmptyState, ErrorState, LoadingState, useThemeColors } from '@/components/ui';
import { t } from '@/i18n';
import type { GeoPoint } from '@/types/api';

import { useItemFeed } from '../hooks/use-items';
import { hasExtraFilter, type ExploreFilter } from '../utils/explore-filter';
import { ItemRow } from './item-row';

type Props = {
  filter: ExploreFilter;
  me: GeoPoint | null;
  topInset: number;
  /** Bỏ lọc danh mục và thời gian (nút ở màn rỗng). */
  onClearFilter: () => void;
};

/** Danh sách tin đang mở mới nhất, kéo xuống để tải lại, cuộn tới cuối để tải thêm. */
export function ItemFeed({ filter, me, topInset, onClearFilter }: Props) {
  const theme = useThemeColors();
  const feed = useItemFeed(filter);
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
        paddingHorizontal: 20,
        paddingBottom: 24,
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
        hasExtraFilter(filter) ? (
          <EmptyState
            title={t('Không có tin nào khớp bộ lọc')}
            hint={t('Thử chọn loại đồ khác hoặc khoảng thời gian dài hơn.')}
            icon="search"
            action={<Button title={t('Bỏ lọc')} variant="secondary" onPress={onClearFilter} />}
          />
        ) : (
          <EmptyState
            title={t('Chưa có tin nào')}
            hint={
              filter.type === 'lost'
                ? t('Chưa ai báo mất đồ. Hy vọng sẽ luôn như vậy.')
                : t('Nhặt được gì trong trường? Đăng lên để chủ nhân tìm thấy.')
            }
            icon="inbox"
            action={
              <Button
                title={t('Đăng tin')}
                variant="secondary"
                onPress={() => router.push('/post')}
              />
            }
          />
        )
      }
    />
  );
}
