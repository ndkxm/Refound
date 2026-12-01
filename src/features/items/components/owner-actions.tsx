import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { Button, Chip } from '@/components/ui';
import type { ItemOwner } from '@/types/api';

import { useDeleteItem, useItemCommand, type ItemCommand } from '../hooks/use-items';
import { CLOSE_REASONS, ownerActions } from '../utils/item-actions';

const blockedNote: Partial<Record<ItemOwner['status'], string>> = {
  claimed: 'Tin đang trong quá trình xác minh chủ nhân nên chưa sửa, đóng hay xóa được.',
  under_review: 'Tin đang chờ quản trị viên xem xét nên chưa sửa, đóng hay xóa được.',
};

const fail = (e: Error) => Alert.alert('Chưa thực hiện được', e.message);

/** Các thao tác của chủ tin (FR-ITEM-05); chỉ hiện nút hợp lệ với trạng thái hiện tại (05 §5.1). */
export function OwnerActions({ item }: { item: ItemOwner }) {
  const command = useItemCommand(item.id);
  const deletion = useDeleteItem(item.id);
  const [closing, setClosing] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const actions = ownerActions(item.type, item.status);
  const busy = command.isPending || deletion.isPending;

  const run = (cmd: ItemCommand) =>
    command.mutate(cmd, { onSuccess: () => setClosing(false), onError: fail });

  const confirmMarkFound = () =>
    Alert.alert(
      'Bạn đã tìm thấy đồ?',
      'Tin sẽ chuyển sang "Đã trả lại" và không còn hiện công khai.',
      [
        { text: 'Chưa', style: 'cancel' },
        { text: 'Đã tìm thấy', onPress: () => run({ kind: 'markFound' }) },
      ],
    );

  const confirmDelete = () =>
    Alert.alert(
      'Xóa tin này?',
      'Tin sẽ biến mất khỏi danh sách của bạn và của mọi người. Không hoàn tác được.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa tin',
          style: 'destructive',
          onPress: () =>
            deletion.mutate(undefined, { onSuccess: () => router.back(), onError: fail }),
        },
      ],
    );

  const note = blockedNote[item.status];
  if (note) return <Text className="text-label text-stone-500 dark:text-stone-400">{note}</Text>;

  return (
    <View className="gap-3">
      {actions.includes('renew') ? (
        <View className="gap-2">
          <Text className="text-label text-stone-500 dark:text-stone-400">
            Tin đã hết hạn sau 30 ngày không hoạt động. Gia hạn để tin hiện lại và tiếp tục được đối
            chiếu.
          </Text>
          <Button
            title="Gia hạn tin"
            loading={command.isPending}
            disabled={busy}
            onPress={() => run({ kind: 'renew' })}
          />
        </View>
      ) : null}

      {actions.includes('markFound') ? (
        <Button title="Tôi đã tìm thấy đồ" disabled={busy} onPress={confirmMarkFound} />
      ) : null}

      {actions.includes('edit') ? (
        <Button
          title="Sửa tin"
          variant="secondary"
          disabled={busy}
          onPress={() => router.push({ pathname: '/items/[id]/edit', params: { id: item.id } })}
        />
      ) : null}

      {actions.includes('close') && !closing ? (
        <Button
          title="Đóng tin"
          variant="secondary"
          disabled={busy}
          onPress={() => setClosing(true)}
        />
      ) : null}

      {closing ? (
        <View className="gap-3 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <Text className="text-body font-semibold text-stone-900 dark:text-stone-100">
            Vì sao bạn đóng tin?
          </Text>
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
            {CLOSE_REASONS[item.type].map((r) => (
              <Chip key={r} label={r} selected={reason === r} onPress={() => setReason(r)} />
            ))}
          </View>
          <View className="flex-row gap-2">
            <Button
              title="Thôi"
              variant="ghost"
              disabled={busy}
              onPress={() => setClosing(false)}
              className="flex-1"
            />
            <Button
              title="Đóng tin"
              loading={command.isPending}
              disabled={!reason || busy}
              onPress={() => reason && run({ kind: 'close', reason })}
              className="flex-1"
            />
          </View>
        </View>
      ) : null}

      {actions.includes('delete') ? (
        <Button
          title={deletion.isPending ? 'Đang xóa…' : 'Xóa tin'}
          variant="ghost-danger"
          disabled={busy}
          onPress={confirmDelete}
          className="self-start"
        />
      ) : null}
    </View>
  );
}
