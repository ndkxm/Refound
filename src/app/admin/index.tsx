import { router } from 'expo-router';
import { Alert, FlatList, RefreshControl, Text, View } from 'react-native';

import { Button, Card, Header, Screen, useThemeColors } from '@/components/ui';
import type { AdminCommand, Report } from '@/features/moderation/api/moderation-api';
import { useAdminCommand, useReports } from '@/features/moderation/hooks/use-moderation';
import { formatRelative } from '@/lib/format-time';

/** Hàng chờ của quản trị viên (FR-ITEM-06, BR-10, FR-CLAIM-06, FR-AUTH-03). Server chặn người thường (X18). */
export default function AdminScreen() {
  const theme = useThemeColors();
  const reports = useReports();
  const command = useAdminCommand();

  const run = (title: string, cmd: AdminCommand) =>
    Alert.alert(title, 'Thao tác này có hiệu lực ngay.', [
      { text: 'Thôi', style: 'cancel' },
      {
        text: 'Đồng ý',
        onPress: () =>
          command.mutate(cmd, { onError: (e) => Alert.alert('Chưa thực hiện được', e.message) }),
      },
    ]);

  return (
    <>
      <Header title="Quản trị" />
      <Screen
        edges={['bottom']}
        loading={reports.isPending}
        error={reports.error}
        onRetry={() => void reports.refetch()}
        empty={reports.data?.length === 0}
        emptyIcon="check"
        emptyTitle="Không có báo cáo nào chờ xử lý"
      >
        <FlatList
          data={reports.data}
          keyExtractor={(r) => r.id}
          contentContainerClassName="gap-3 p-4"
          refreshControl={
            <RefreshControl
              refreshing={reports.isRefetching}
              onRefresh={() => void reports.refetch()}
              colors={[theme.spinner]}
            />
          }
          renderItem={({ item: r }) => <ReportCard report={r} busy={command.isPending} run={run} />}
        />
      </Screen>
    </>
  );
}

function ReportCard({
  report: r,
  busy,
  run,
}: {
  report: Report;
  busy: boolean;
  run: (title: string, cmd: AdminCommand) => void;
}) {
  const itemId = r.itemId;
  const claimId = r.claimId;
  const authorId = r.authorId;
  return (
    <Card>
      <View className="gap-1">
        <Text className="text-label font-semibold text-stone-900 dark:text-stone-100">
          {itemId ? `Báo cáo tin · ${r.itemStatus}` : `Báo cáo yêu cầu nhận · ${r.claimStatus}`}
        </Text>
        <Text className="text-body text-stone-700 dark:text-stone-300">{r.reason}</Text>
        <Text className="text-caption text-stone-500 dark:text-stone-400">
          {formatRelative(r.createdAt)}
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-2 pt-3">
        {itemId ? (
          <Button
            title="Xem tin"
            variant="secondary"
            onPress={() => router.push({ pathname: '/items/[id]', params: { id: itemId } })}
          />
        ) : null}
        {itemId && r.itemStatus === 'under_review' ? (
          <>
            <Button
              title="Khôi phục"
              variant="secondary"
              disabled={busy}
              onPress={() => run('Khôi phục tin?', { kind: 'restore', itemId })}
            />
            <Button
              title="Gỡ tin"
              variant="danger"
              disabled={busy}
              onPress={() => run('Gỡ tin? Tác giả bị trừ 10 uy tín.', { kind: 'remove', itemId })}
            />
          </>
        ) : null}
        {claimId && r.claimStatus === 'disputed' ? (
          <>
            <Button
              title="Lỗi người gửi"
              variant="secondary"
              disabled={busy}
              onPress={() =>
                run('Người gửi vi phạm?', { kind: 'resolve', claimId, faultUserId: r.claimantId })
              }
            />
            <Button
              title="Lỗi người nhặt"
              variant="secondary"
              disabled={busy}
              onPress={() =>
                run('Người nhặt vi phạm?', { kind: 'resolve', claimId, faultUserId: r.finderId })
              }
            />
            <Button
              title="Không ai sai"
              variant="ghost"
              disabled={busy}
              onPress={() =>
                run('Đóng tranh chấp, không trừ điểm?', {
                  kind: 'resolve',
                  claimId,
                  faultUserId: null,
                })
              }
            />
          </>
        ) : null}
        {authorId ? (
          <Button
            title="Khóa tác giả"
            variant="ghost-danger"
            disabled={busy}
            onPress={() => run('Khóa tài khoản tác giả?', { kind: 'lock', userId: authorId })}
          />
        ) : null}
      </View>
    </Card>
  );
}
