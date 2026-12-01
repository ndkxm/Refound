import { router } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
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
import { signOut, useDeleteAccount } from '@/features/auth/hooks/use-auth';
import { ItemRow } from '@/features/items/components/item-row';
import { useMyItems } from '@/features/items/hooks/use-items';
import { useAuthStore } from '@/stores/auth-store';

/** Tab "Của tôi": hồ sơ ngắn, mọi tin mình đã đăng (mọi trạng thái), đăng xuất, xóa tài khoản. */
export default function Profile() {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const user = useAuthStore((s) => s.user);
  const mine = useMyItems();
  const deletion = useDeleteAccount();

  // FR-AUTH-04: nói rõ cái gì mất và cái gì còn (van-de V16) trước khi xóa.
  const confirmDelete = () =>
    Alert.alert(
      'Xóa tài khoản?',
      'Mọi tin bạn đã đăng sẽ bị gỡ, tin nhắn bạn đã gửi bị xóa, tên bạn hiện với người khác thành "Người dùng đã xóa". Không hoàn tác được.\n\nBạn sẽ chọn lại tài khoản Google để xác nhận.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa tài khoản',
          style: 'destructive',
          onPress: () =>
            deletion.mutate(undefined, {
              onError: (e) => Alert.alert('Chưa xóa được tài khoản', e.message),
            }),
        },
      ],
    );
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
      <Button title="Yêu cầu nhận đồ" variant="secondary" onPress={() => router.push('/claims')} />
      <Button
        title="Cài đặt thông báo"
        variant="secondary"
        onPress={() => router.push('/settings/notifications')}
      />
      {user?.role === 'admin' ? (
        <Button title="Quản trị" variant="secondary" onPress={() => router.push('/admin')} />
      ) : null}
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
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: deletion.isPending }}
              disabled={deletion.isPending}
              onPress={confirmDelete}
              hitSlop={8}
              className="min-h-touch justify-center self-start px-1 active:opacity-60"
            >
              <Text className="text-label text-stone-500 underline dark:text-stone-400">
                {deletion.isPending ? 'Đang xóa tài khoản…' : 'Xóa tài khoản'}
              </Text>
            </Pressable>
          </View>
        }
      />
    </View>
  );
}
