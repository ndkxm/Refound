import { useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, View } from 'react-native';

import { Button, Header, Screen, Segmented, useThemeColors } from '@/components/ui';
import type { AdminCommand } from '@/features/moderation/api/moderation-api';
import { ClaimReportCard } from '@/features/moderation/components/claim-report-card';
import { ItemReportCard } from '@/features/moderation/components/item-report-card';
import { LockedUserRow } from '@/features/moderation/components/locked-user-row';
import {
  useAdminCommand,
  useLockedUsers,
  useReports,
} from '@/features/moderation/hooks/use-moderation';
import { claimReports, groupItemReports } from '@/features/moderation/utils/group-reports';
import { t } from '@/i18n';

type Tab = 'items' | 'claims' | 'locked';

const count = (n: number | undefined) => (n ? ` (${n})` : '');

/**
 * Quản trị (FR-ITEM-06, BR-10, FR-CLAIM-06, FR-AUTH-03): tin bị báo cáo (gộp theo tin), báo cáo yêu cầu nhận
 * (tranh chấp, hủy có báo vi phạm), tài khoản đang bị khóa. Server chặn người thường (X18).
 */
export default function AdminScreen() {
  const theme = useThemeColors();
  const [tab, setTab] = useState<Tab>('items');
  const reports = useReports();
  const locked = useLockedUsers();
  const command = useAdminCommand();

  const items = useMemo(() => groupItemReports(reports.data ?? []), [reports.data]);
  const claims = useMemo(() => claimReports(reports.data ?? []), [reports.data]);

  const run = (title: string, message: string, cmd: AdminCommand) =>
    Alert.alert(title, message, [
      { text: t('Thôi'), style: 'cancel' },
      {
        text: t('Đồng ý'),
        onPress: () =>
          command.mutate(cmd, { onError: (e) => Alert.alert(t('Chưa thực hiện được'), e.message) }),
      },
    ]);

  const refresh = (q: { isRefetching: boolean; refetch: () => unknown }) => (
    <RefreshControl
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
      colors={[theme.spinner]}
    />
  );
  const busy = command.isPending;
  // danh sách rỗng thì không còn gì để kéo xuống tải lại
  const reload = (q: { refetch: () => unknown }) => (
    <Button title={t('Tải lại')} variant="secondary" onPress={() => void q.refetch()} />
  );

  return (
    <>
      <Header title={t('Quản trị')} />
      <View className="flex-1 bg-stone-50 dark:bg-stone-950">
        <View className="px-4 pt-3">
          <Segmented
            label={t('Hàng chờ quản trị')}
            value={tab}
            onChange={setTab}
            options={[
              { value: 'items', label: t('Tin{0}', count(reports.data && items.length)) },
              { value: 'claims', label: t('Yêu cầu{0}', count(reports.data && claims.length)) },
              { value: 'locked', label: t('Bị khóa{0}', count(locked.data?.length)) },
            ]}
          />
        </View>

        {tab === 'locked' ? (
          <Screen
            edges={['bottom']}
            loading={locked.isPending}
            error={locked.error}
            onRetry={() => void locked.refetch()}
            empty={locked.data?.length === 0}
            emptyIcon="lock"
            emptyTitle={t('Không có tài khoản nào bị khóa')}
            emptyAction={reload(locked)}
          >
            <FlatList
              data={locked.data}
              keyExtractor={(u) => u.id}
              contentContainerClassName="gap-3 p-4"
              refreshControl={refresh(locked)}
              renderItem={({ item: u }) => <LockedUserRow user={u} busy={busy} run={run} />}
            />
          </Screen>
        ) : (
          <Screen
            edges={['bottom']}
            loading={reports.isPending}
            error={reports.error}
            onRetry={() => void reports.refetch()}
            empty={(tab === 'items' ? items : claims).length === 0}
            emptyIcon="check"
            emptyTitle={
              tab === 'items'
                ? t('Không có tin nào bị báo cáo')
                : t('Không có yêu cầu nào cần xử lý')
            }
            emptyAction={reload(reports)}
          >
            {tab === 'items' ? (
              <FlatList
                data={items}
                keyExtractor={(g) => g.itemId}
                contentContainerClassName="gap-3 p-4"
                refreshControl={refresh(reports)}
                renderItem={({ item: g }) => <ItemReportCard group={g} busy={busy} run={run} />}
              />
            ) : (
              <FlatList
                data={claims}
                keyExtractor={(r) => r.id}
                contentContainerClassName="gap-3 p-4"
                refreshControl={refresh(reports)}
                renderItem={({ item: r }) => <ClaimReportCard report={r} busy={busy} run={run} />}
              />
            )}
          </Screen>
        )}
      </View>
    </>
  );
}
