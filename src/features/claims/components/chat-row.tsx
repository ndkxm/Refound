import { Pressable, Text, View } from 'react-native';

import { Icon, useThemeColors } from '@/components/ui';
import { Avatar } from '@/features/auth/components/avatar';
import { t } from '@/i18n';
import { formatRelative } from '@/lib/format-time';
import type { ChatSummary } from '@/types/api';
import { cn } from '@/utils/cn';

import { chatPreview, chatTitle } from '../utils/chat-preview';

/** Một cuộc chat: người kia (hoặc nhãn QR), tin cuối, thời gian; chưa đọc thì nổi thành thẻ, chữ đậm và có chấm. */
export function ChatRow({ chat, onPress }: { chat: ChatSummary; onPress: () => void }) {
  const theme = useThemeColors();
  const title = chatTitle(chat);
  const preview = chatPreview(chat);
  const time = formatRelative(chat.lastAt);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${chat.unread ? t('Chưa đọc. ') : ''}${title}. ${preview}. ${time}`}
      onPress={onPress}
      className={cn(
        'flex-row items-center gap-3.5 rounded-2xl border p-3.5 active:bg-stone-100 dark:active:bg-stone-800',
        chat.unread
          ? 'border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900'
          : 'border-stone-50 bg-stone-50 dark:border-stone-950 dark:bg-stone-950',
      )}
    >
      {chat.kind === 'claim' ? (
        <Avatar name={title} />
      ) : (
        <View className="h-12 w-12 items-center justify-center rounded-full bg-lost-100 dark:bg-lost-950">
          <Icon name="qr-code" size={20} color={theme.lost} />
        </View>
      )}
      <View className="flex-1 gap-0.5">
        <Text
          numberOfLines={1}
          className={cn(
            'text-body text-stone-900 dark:text-stone-100',
            chat.unread ? 'font-semibold' : 'font-normal',
          )}
        >
          {title}
        </Text>
        <Text
          numberOfLines={1}
          className={cn(
            'text-label',
            chat.unread
              ? 'font-semibold text-stone-900 dark:text-stone-100'
              : 'text-stone-600 dark:text-stone-400',
          )}
        >
          {preview}
        </Text>
        <Text className="pt-1 text-caption text-stone-500 dark:text-stone-400">{time}</Text>
      </View>
      <View
        className={cn(
          'h-2.5 w-2.5 rounded-full',
          chat.unread ? 'bg-brand-700 dark:bg-brand-300' : 'bg-transparent',
        )}
      />
    </Pressable>
  );
}
