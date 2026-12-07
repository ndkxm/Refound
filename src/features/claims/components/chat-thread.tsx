import { useState } from 'react';
import { Alert, FlatList, Text, TextInput, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton, Screen, useThemeColors } from '@/components/ui';
import { formatRelative } from '@/lib/format-time';
import type { ChatMessage, ClaimStatus } from '@/types/api';
import { cn } from '@/utils/cn';

import { useMessages, useSendMessage } from '../hooks/use-chat';
import { isPending } from '../utils/chat-cache';

const MAX_BODY = 1000;

/**
 * Chat ẩn danh của claim (FR-CLAIM-03): chỉ gửi được khi claim `accepted`, đọc lại được sau đó. Tin đến qua sự kiện
 * WebSocket (tải lại danh sách), không gửi qua WebSocket.
 */
export function ChatThread({ claimId, status }: { claimId: string; status: ClaimStatus }) {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const messages = useMessages(claimId);
  const send = useSendMessage(claimId);
  const [draft, setDraft] = useState('');
  const canWrite = status === 'accepted';
  const body = draft.trim();

  const submit = () => {
    if (!body) return;
    setDraft(''); // ô trống ngay nên chạm hai lần không gửi trùng
    send.mutate(body, {
      onError: (e) => {
        setDraft((d) => d || body); // trả lại nội dung để gửi lại, trừ khi đã gõ tin mới
        Alert.alert('Chưa gửi được', e.message);
      },
    });
  };

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1">
      <Screen
        edges={[]}
        loading={messages.isPending}
        error={messages.error}
        onRetry={() => void messages.refetch()}
        empty={messages.data?.length === 0}
        emptyIcon="inbox"
        emptyTitle="Chưa có tin nhắn"
        emptyHint={
          canWrite
            ? 'Hẹn giờ và chỗ gặp để trả đồ. Đừng gửi số điện thoại hay mật khẩu.'
            : 'Chỉ nhắn tin được khi yêu cầu đang được chấp nhận.'
        }
      >
        <FlatList
          inverted
          data={[...(messages.data ?? [])].reverse()}
          keyExtractor={(m) => String(m.id)}
          contentContainerClassName="gap-2 px-4 py-3"
          renderItem={({ item }) => <Bubble message={item} />}
        />
      </Screen>

      {canWrite ? (
        <View
          className="flex-row items-end gap-2 border-t border-stone-200 bg-white px-3 pt-2 dark:border-stone-800 dark:bg-stone-900"
          style={{ paddingBottom: insets.bottom + 8 }}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Nhắn tin…"
            placeholderTextColor={theme.muted}
            accessibilityLabel="Nội dung tin nhắn"
            multiline
            maxLength={MAX_BODY}
            className="max-h-32 min-h-11 flex-1 rounded-2xl bg-stone-100 px-4 py-2.5 text-body text-stone-900 dark:bg-stone-800 dark:text-stone-100"
          />
          <IconButton
            icon="send"
            label="Gửi tin nhắn"
            color={body ? theme.found : theme.muted}
            onPress={submit}
          />
        </View>
      ) : (
        <Text
          className="border-t border-stone-200 px-4 pt-3 text-center text-label text-stone-500 dark:border-stone-800 dark:text-stone-400"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          Cuộc trò chuyện đã đóng. Bạn vẫn xem lại được tin nhắn cũ.
        </Text>
      )}
    </KeyboardAvoidingView>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  return (
    <View className={cn('max-w-[80%] gap-0.5', message.mine ? 'items-end self-end' : 'self-start')}>
      <View
        className={cn(
          'rounded-2xl px-3.5 py-2',
          message.mine ? 'bg-brand-700 dark:bg-brand-300' : 'bg-stone-200 dark:bg-stone-800',
        )}
      >
        <Text
          className={cn(
            'text-body',
            message.mine ? 'text-white dark:text-stone-950' : 'text-stone-900 dark:text-stone-100',
          )}
        >
          {message.body}
        </Text>
      </View>
      <Text className="text-caption text-stone-500 dark:text-stone-400">
        {isPending(message) ? 'Đang gửi…' : formatRelative(message.createdAt)}
      </Text>
    </View>
  );
}
