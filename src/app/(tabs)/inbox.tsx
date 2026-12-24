import { type Href, router } from 'expo-router';
import { ActivityIndicator, Alert, FlatList, RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Screen, useThemeColors } from '@/components/ui';
import { NotificationRow } from '@/features/notifications/components/notification-row';
import {
  useDeleteAll,
  useMarkAllRead,
  useMarkRead,
  useNotifications,
} from '@/features/notifications/hooks/use-notifications';
import { notificationRoute } from '@/features/notifications/utils/notification-route';
import { t } from '@/i18n';
import type { AppNotification } from '@/types/api';

/** Hộp thông báo (FR-NOTI-02): còn đủ dù người dùng tắt push. Chạm một dòng thì đánh dấu đã đọc và mở đúng màn. */
export default function InboxScreen() {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const inbox = useNotifications();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const clear = useDeleteAll();
  const rows = inbox.data?.pages.flatMap((p) => p.items) ?? [];
  const unread = inbox.data?.pages[0]?.unreadCount ?? 0;

  const open = (n: AppNotification) => {
    if (!n.readAt) markRead.mutate(n.id);
    const route = notificationRoute(n.type, n.payload);
    if (route) router.push(route as Href);
  };

  const confirmClear = () =>
    Alert.alert(t('Xóa hết thông báo?'), t('Không khôi phục lại được.'), [
      { text: t('Hủy'), style: 'cancel' },
      {
        text: t('Xóa hết'),
        style: 'destructive',
        onPress: () =>
          clear.mutate(undefined, {
            onError: (e) => Alert.alert(t('Chưa xóa được'), e.message),
          }),
      },
    ]);

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950" style={{ paddingTop: insets.top }}>
      <View className="gap-1 px-4 pb-3 pt-6">
        <Text
          accessibilityRole="header"
          className="text-display font-bold tracking-tight text-stone-900 dark:text-stone-50"
        >
          {t('Thông báo')}
        </Text>
        {rows.length > 0 ? (
          <View className="-mr-5 flex-row items-center">
            <Text className="flex-1 text-body text-stone-600 dark:text-stone-400">
              {unread > 0 ? t('{0} chưa đọc', unread) : t('Bạn đã đọc hết')}
            </Text>
            {unread > 0 ? (
              <Button
                title={t('Đã đọc hết')}
                variant="ghost"
                loading={markAll.isPending}
                onPress={() =>
                  markAll.mutate(undefined, {
                    onError: (e) => Alert.alert(t('Chưa thực hiện được'), e.message),
                  })
                }
              />
            ) : null}
            <Button
              title={t('Xóa hết')}
              variant="ghost"
              loading={clear.isPending}
              onPress={confirmClear}
            />
          </View>
        ) : null}
      </View>
      <Screen
        edges={[]}
        loading={inbox.isPending}
        error={inbox.error}
        onRetry={() => void inbox.refetch()}
        empty={rows.length === 0}
        emptyIcon="inbox"
        emptyTitle={t('Chưa có thông báo')}
        emptyHint={t('Khi có món giống đồ bạn mất hay có người gửi yêu cầu, thông báo hiện ở đây.')}
      >
        <FlatList
          data={rows}
          keyExtractor={(n) => String(n.id)}
          contentContainerClassName="gap-2 px-4 pb-6"
          renderItem={({ item }) => <NotificationRow n={item} onPress={() => open(item)} />}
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
