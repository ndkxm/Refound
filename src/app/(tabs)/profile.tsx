import { router } from 'expo-router';
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Button,
  EmptyState,
  ErrorState,
  Icon,
  LoadingState,
  SectionLabel,
  useThemeColors,
} from '@/components/ui';
import { Avatar } from '@/features/auth/components/avatar';
import { signOut } from '@/features/auth/hooks/use-auth';
import { ItemRow } from '@/features/items/components/item-row';
import { useMyItems } from '@/features/items/hooks/use-items';
import { useAuthStore } from '@/stores/auth-store';

/** Tab "Của tôi": hồ sơ ngắn, mọi tin mình đã đăng (mọi trạng thái), đăng xuất. */
export default function Profile() {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const user = useAuthStore((s) => s.user);
  const mine = useMyItems();
  const items =
    mine.data?.pages.flatMap((p) =>
      p.items.map((i) => ({ ...i, thumbUrl: i.images[0]?.thumbUrl ?? null })),
    ) ?? [];

  const header = (
    <View className="gap-6 pb-2">
      <View className="flex-row items-center gap-4">
        <Avatar name={user?.displayName} url={user?.avatarUrl} size="lg" />
        <View className="flex-1 gap-0.5">
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            className="text-title font-bold text-stone-900 dark:text-stone-50"
          >
            {user?.displayName}
          </Text>
          <Text className="text-label text-stone-500 dark:text-stone-400">
            Điểm uy tín {user?.reputation ?? 0}
          </Text>
        </View>
      </View>
      <SectionLabel>Tin của tôi</SectionLabel>
    </View>
  );

  let body: React.ReactNode = null;
  if (mine.isPending) body = <LoadingState />;
  else if (mine.isError && !mine.data)
    body = <ErrorState message={mine.error.message} onRetry={() => void mine.refetch()} />;
  else
    body = (
      <EmptyState
        title="Bạn chưa đăng tin nào"
        hint="Nhặt được hay làm mất đồ, đăng lên để Refound giúp tìm."
        icon="package"
        action={
          <Button
            title="Đăng tin đầu tiên"
            variant="secondary"
            onPress={() => router.push('/post')}
          />
        }
      />
    );

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      <FlatList
        data={mine.isSuccess ? items : []}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <ItemRow item={item} showStatus />}
        ListHeaderComponent={header}
        ListEmptyComponent={<View className="flex-1">{body}</View>}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 24,
          gap: 10,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={mine.isRefetching && !mine.isFetchingNextPage}
            onRefresh={() => void mine.refetch()}
            colors={[theme.spinner]}
          />
        }
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (mine.hasNextPage && !mine.isFetchingNextPage) void mine.fetchNextPage();
        }}
        ListFooterComponent={
          <View className="gap-4 pt-6">
            {mine.isFetchingNextPage ? <ActivityIndicator color={theme.spinner} /> : null}
            <View className="h-px bg-stone-200 dark:bg-stone-800" />
            <Button
              title="Đăng xuất"
              variant="ghost-danger"
              icon={<Icon name="log-out" size={20} color={theme.danger} />}
              onPress={() => void signOut()}
              className="self-start"
            />
          </View>
        }
      />
    </View>
  );
}
