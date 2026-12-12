import { Text, View } from 'react-native';

import { type Msg, t } from '@/i18n';
import type { ItemStatus, ItemType } from '@/types/api';
import { cn } from '@/utils/cn';

const typeStyle: Record<ItemType, { label: Msg; box: string; dot: string; text: string }> = {
  found: {
    label: 'Nhặt được',
    box: 'bg-brand-50 dark:bg-brand-950',
    dot: 'bg-brand-700 dark:bg-brand-300',
    text: 'text-brand-800 dark:text-brand-200',
  },
  lost: {
    label: 'Bị mất',
    box: 'bg-lost-50 dark:bg-lost-950',
    dot: 'bg-lost-700 dark:bg-lost-300',
    text: 'text-lost-800 dark:text-lost-300',
  },
};

/** Nhãn loại tin. Có chữ đi kèm màu nên không chỉ dựa vào màu để phân biệt. */
export function TypeBadge({ type }: { type: ItemType }) {
  const s = typeStyle[type];
  return (
    <View className={cn('flex-row items-center gap-1.5 self-start rounded px-2 py-0.5', s.box)}>
      <View className={cn('h-1.5 w-1.5 rounded-full', s.dot)} />
      <Text className={cn('text-caption font-semibold', s.text)}>{t(s.label)}</Text>
    </View>
  );
}

const statusLabel: Record<ItemStatus, Msg> = {
  open: 'Đang mở',
  claimed: 'Đang xác minh chủ',
  returned: 'Đã trả lại',
  closed: 'Đã đóng',
  expired: 'Hết hạn',
  under_review: 'Đang kiểm duyệt',
};

/** Trạng thái tin (chỉ hiện khi khác "đang mở" ở danh sách công khai, luôn hiện ở "Tin của tôi"). */
export function StatusBadge({ status }: { status: ItemStatus }) {
  const done = status === 'returned';
  return (
    <View
      className={cn(
        'self-start rounded border px-2.5 py-0.5',
        done ? 'border-brand-200 dark:border-brand-800' : 'border-stone-300 dark:border-stone-700',
      )}
    >
      <Text
        className={cn(
          'text-caption font-medium',
          done ? 'text-brand-800 dark:text-brand-200' : 'text-stone-600 dark:text-stone-300',
        )}
      >
        {t(statusLabel[status])}
      </Text>
    </View>
  );
}
