import { type Href, router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Screen, useThemeColors } from '@/components/ui';
import {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
} from '@/features/notifications/hooks/use-notifications';
import { notificationRoute } from '@/features/notifications/utils/notification-route';
import { formatRelative } from '@/lib/format-time';
import type { AppNotification } from '@/types/api';
import { cn } from '@/utils/cn';

/** Hộp thông báo (FR-NOTI-02): còn đủ dù người dùng tắt push. Chạm một dòng thì đánh dấu đã đọc và mở đúng màn. */
export default function InboxScreen() {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const inbox = useNotifications();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const rows = inbox.data?.pages.flatMap((p) => p.items) ?? [];
  const unread = inbox.data?.pages[0]?.unreadCount ?? 0;

  const open = (n: AppNotification) => {
    if (!n.readAt) markRead.mutate(n.id);
    const route = notificationRoute(n.type, n.payload);
    if (route) router.push(route as Href);
  };

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-4 pb-2 pt-4">
        <Text
          accessibilityRole="header"
          className="text-title font-bold text-stone-900 dark:text-stone-50"
        >
          Thông báo
        </Text>
        {unread > 0 ? (
          <Button
            title="Đã đọc hết"
            variant="ghost"
            loading={markAll.isPending}
            onPress={() => markAll.mutate()}
          />
        ) : null}
      </View>
      <Screen
        edges={[]}
        loading={inbox.isPending}
        error={inbox.error}
        onRetry={() => void inbox.refetch()}
        empty={rows.length === 0}
        emptyIcon="inbox"
        emptyTitle="Chưa có thông báo"
        emptyHint="Khi có món giống đồ bạn mất hay có người gửi yêu cầu, thông báo hiện ở đây."
      >
        <FlatList
          data={rows}
          keyExtractor={(n) => String(n.id)}
          contentContainerClassName="pb-6"
          renderItem={({ item }) => <Row n={item} onPress={() => open(item)} />}
          ItemSeparatorComponent={() => (
            <View className="mx-4 h-px bg-stone-200 dark:bg-stone-800" />
          )}
          refreshControl={
            <RefreshControl
              refreshing={inbox.isRefetching && !inbox.isFetchingNextPage}
              onRefresh={() => void inbox.refetch()}
              colors={[theme.spinner]}
            />
          }
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (inbox.hasNextPage && !inbox.isFetchingNextPage) void inbox.fetchNextPage();
          }}
          ListFooterComponent={
            inbox.isFetchingNextPage ? <ActivityIndicator color={theme.spinner} /> : undefined
          }
        />
      </Screen>
    </View>
  );
}

function Row({ n, onPress }: { n: AppNotification; onPress: () => void }) {
  const unread = !n.readAt;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${unread ? 'Chưa đọc. ' : ''}${n.title}. ${n.body}`}
      onPress={onPress}
      className="flex-row gap-3 px-4 py-3.5 active:bg-stone-100 dark:active:bg-stone-900"
    >
      <View
        className={cn(
          'mt-2 h-2.5 w-2.5 rounded-full',
          unread ? 'bg-brand-700 dark:bg-brand-300' : 'bg-transparent',
        )}
      />
      <View className="flex-1 gap-0.5">
        <Text
          className={cn(
            'text-body text-stone-900 dark:text-stone-100',
            unread ? 'font-semibold' : 'font-normal',
          )}
        >
          {n.title}
        </Text>
        <Text className="text-label text-stone-600 dark:text-stone-400">{n.body}</Text>
        <Text className="text-caption text-stone-500 dark:text-stone-400">
          {formatRelative(n.createdAt)}
        </Text>
      </View>
    </Pressable>
  );
}
