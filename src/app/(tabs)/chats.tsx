import { router } from 'expo-router';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen, useThemeColors } from '@/components/ui';
import { ChatRow } from '@/features/claims/components/chat-row';
import { useChats } from '@/features/claims/hooks/use-chat';
import { t } from '@/i18n';
import type { ChatSummary } from '@/types/api';

const open = ({ kind, id }: ChatSummary) =>
  router.push({
    pathname: kind === 'claim' ? '/claims/[id]/chat' : '/tags/scans/[id]',
    params: { id },
  });

/** Tab "Chat": mọi cuộc trò chuyện nhận đồ và nhãn QR, mới nhất trước. */
export default function ChatsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const chats = useChats();

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950" style={{ paddingTop: insets.top }}>
      <Text
        accessibilityRole="header"
        className="px-4 pb-3 pt-6 text-display font-bold tracking-tight text-stone-900 dark:text-stone-50"
      >
        {t('Chat')}
      </Text>
      <Screen
        edges={[]}
        loading={chats.isPending}
        error={chats.error}
        onRetry={() => void chats.refetch()}
        empty={chats.data?.length === 0}
        emptyIcon="message"
        emptyTitle={t('Chưa có cuộc trò chuyện nào')}
        emptyHint={t(
          'Khi yêu cầu nhận đồ được chấp nhận hoặc có người quét nhãn QR, cuộc trò chuyện hiện ở đây.',
        )}
      >
        <FlatList
          data={chats.data}
          keyExtractor={(c) => `${c.kind}-${c.id}`}
          contentContainerClassName="gap-2 px-4 pb-6"
          renderItem={({ item }) => <ChatRow chat={item} onPress={() => open(item)} />}
          refreshControl={
            <RefreshControl
              refreshing={chats.isRefetching}
              onRefresh={() => void chats.refetch()}
              colors={[theme.spinner]}
            />
          }
        />
      </Screen>
    </View>
  );
}
