import { Pressable, Text, View } from 'react-native';

import { Icon, type IconName, useThemeColors } from '@/components/ui';
import { t, tr } from '@/i18n';
import { formatRelative } from '@/lib/format-time';
import type { AppNotification } from '@/types/api';
import { cn } from '@/utils/cn';

type Tone = 'found' | 'lost' | 'muted';

const tile: Record<Tone, string> = {
  found: 'bg-brand-100 dark:bg-brand-900',
  lost: 'bg-lost-100 dark:bg-lost-950',
  muted: 'bg-stone-200 dark:bg-stone-800',
};

/** Mã loại của server (`NotificationType`); loại chưa biết thì hiện icon hộp thư. */
const looks: Partial<Record<string, { icon: IconName; tone: Tone }>> = {
  match_found: { icon: 'search', tone: 'lost' },
  match_found_finder: { icon: 'search', tone: 'found' },
  found_reported: { icon: 'map-pin', tone: 'lost' },
  claim_submitted: { icon: 'package', tone: 'found' },
  claim_accepted: { icon: 'check', tone: 'found' },
  handover_done: { icon: 'check', tone: 'found' },
  chat_message: { icon: 'send', tone: 'found' },
  tag_scanned: { icon: 'qr-code', tone: 'lost' },
  tag_message: { icon: 'send', tone: 'found' },
  claim_rejected: { icon: 'x', tone: 'muted' },
  claim_withdrawn: { icon: 'x', tone: 'muted' },
  claim_expired: { icon: 'clock', tone: 'muted' },
  item_expiring: { icon: 'clock', tone: 'muted' },
  item_expired: { icon: 'clock', tone: 'muted' },
  item_under_review: { icon: 'alert', tone: 'lost' },
  item_restored: { icon: 'check', tone: 'found' },
  item_removed: { icon: 'trash', tone: 'muted' },
};

/** Một thông báo: icon theo loại; chưa đọc thì nổi thành thẻ, chữ đậm và có chấm. */
export function NotificationRow({ n, onPress }: { n: AppNotification; onPress: () => void }) {
  const theme = useThemeColors();
  const unread = !n.readAt;
  const title = tr(n.title);
  const body = tr(n.body);
  const { icon, tone } = looks[n.type] ?? { icon: 'inbox', tone: 'muted' };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${unread ? t('Chưa đọc. ') : ''}${title}. ${body}. ${formatRelative(n.createdAt)}`}
      onPress={onPress}
      className={cn(
        'flex-row gap-3.5 rounded-2xl border p-3.5 active:bg-stone-100 dark:active:bg-stone-800',
        unread
          ? 'border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900'
          : 'border-stone-50 bg-stone-50 dark:border-stone-950 dark:bg-stone-950',
      )}
    >
      <View className={cn('h-11 w-11 items-center justify-center rounded-xl', tile[tone])}>
        <Icon name={icon} size={20} color={theme[tone]} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text
          className={cn(
            'text-body text-stone-900 dark:text-stone-100',
            unread ? 'font-semibold' : 'font-normal',
          )}
        >
          {title}
        </Text>
        <Text className="text-label text-stone-600 dark:text-stone-400">{body}</Text>
        <Text className="pt-1 text-caption text-stone-500 dark:text-stone-400">
          {formatRelative(n.createdAt)}
        </Text>
      </View>
      <View
        className={cn(
          'mt-2 h-2.5 w-2.5 rounded-full',
          unread ? 'bg-brand-700 dark:bg-brand-300' : 'bg-transparent',
        )}
      />
    </Pressable>
  );
}
