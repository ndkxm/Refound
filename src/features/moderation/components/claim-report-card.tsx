import { Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { t, trUserText } from '@/i18n';
import { formatRelative } from '@/lib/format-time';
import { cn } from '@/utils/cn';

import type { Report } from '../api/moderation-api';
import type { RunCommand } from './item-report-card';

/**
 * Báo cáo theo yêu cầu nhận đồ. Tranh chấp (C7) phải chọn bên vi phạm; hủy có đánh dấu vi phạm (C5) thì
 * admin xem rồi đóng, muốn xử phạt thì khóa tài khoản.
 */
export function ClaimReportCard({
  report: r,
  busy,
  run,
}: {
  report: Report;
  busy: boolean;
  run: RunCommand;
}) {
  const claimId = r.claimId;
  if (!claimId) return null;
  const disputed = r.claimStatus === 'disputed';
  const claimant = r.claimantName ? trUserText(r.claimantName) : t('Người gửi');
  const finder = r.finderName ? trUserText(r.finderName) : t('Người nhặt');
  const reporter =
    r.reporterId === r.claimantId ? claimant : r.reporterId === r.finderId ? finder : t('Một bên');

  return (
    <Card className={cn(disputed && 'border-lost-300 dark:border-lost-800')}>
      <View className="flex-row items-center gap-2">
        <View
          className={cn(
            'rounded-full px-2.5 py-0.5',
            disputed ? 'bg-lost-50 dark:bg-lost-950' : 'bg-stone-100 dark:bg-stone-800',
          )}
        >
          <Text
            className={cn(
              'text-caption font-semibold',
              disputed ? 'text-lost-800 dark:text-lost-300' : 'text-stone-600 dark:text-stone-300',
            )}
          >
            {disputed ? t('Tranh chấp') : t('Hủy hẹn, có báo vi phạm')}
          </Text>
        </View>
        <View className="flex-1" />
        <Text className="text-caption text-stone-500 dark:text-stone-400">
          {formatRelative(r.createdAt)}
        </Text>
      </View>

      <View className="gap-1 pt-3">
        <Text className="text-body text-stone-700 dark:text-stone-300">
          {t('Người nhận:')} <Text className="font-semibold">{claimant}</Text>
          {'  ·  '}
          {t('Người nhặt:')} <Text className="font-semibold">{finder}</Text>
        </Text>
      </View>

      <View className="mt-3 gap-0.5 rounded-md bg-stone-100 p-3 dark:bg-stone-800">
        <Text className="text-caption text-stone-500 dark:text-stone-400">
          {t('{0} báo:', reporter)}
        </Text>
        <Text className="text-body text-stone-800 dark:text-stone-200">“{r.reason}”</Text>
      </View>

      <View className="flex-row flex-wrap gap-2 pt-3">
        {disputed ? (
          <>
            <Button
              title={t('Lỗi {0}', claimant)}
              variant="secondary"
              disabled={busy}
              onPress={() =>
                run(
                  t('{0} vi phạm?', claimant),
                  t('Người này bị trừ 10 điểm uy tín, yêu cầu bị hủy.'),
                  {
                    kind: 'resolve',
                    claimId,
                    faultUserId: r.claimantId,
                  },
                )
              }
            />
            <Button
              title={t('Lỗi {0}', finder)}
              variant="secondary"
              disabled={busy}
              onPress={() =>
                run(
                  t('{0} vi phạm?', finder),
                  t('Người này bị trừ 10 điểm uy tín, yêu cầu bị hủy.'),
                  {
                    kind: 'resolve',
                    claimId,
                    faultUserId: r.finderId,
                  },
                )
              }
            />
            <Button
              title={t('Không ai sai')}
              variant="ghost"
              disabled={busy}
              onPress={() =>
                run(t('Đóng tranh chấp?'), t('Yêu cầu bị hủy, không ai bị trừ điểm.'), {
                  kind: 'resolve',
                  claimId,
                  faultUserId: null,
                })
              }
            />
          </>
        ) : (
          <Button
            title={t('Đóng báo cáo')}
            variant="secondary"
            disabled={busy}
            onPress={() =>
              run(t('Đóng báo cáo?'), t('Báo cáo rời hàng chờ, không ai bị trừ điểm.'), {
                kind: 'dismiss-claim',
                claimId,
              })
            }
          />
        )}
      </View>

      <View className="flex-row flex-wrap gap-2 pt-1">
        {[
          { id: r.claimantId, name: claimant },
          { id: r.finderId, name: finder },
        ].flatMap(({ id, name }) =>
          id
            ? [
                <Button
                  key={id}
                  title={t('Khóa {0}', name)}
                  variant="ghost-danger"
                  disabled={busy}
                  onPress={() =>
                    run(
                      t('Khóa {0}?', name),
                      t('Người này bị đăng xuất ngay và không dùng app được cho tới khi mở khóa.'),
                      { kind: 'lock', userId: id },
                    )
                  }
                />,
              ]
            : [],
        )}
      </View>
    </Card>
  );
}
