import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { StatusBadge, TypeBadge } from '@/features/items/components/type-badge';
import { useCategoryName } from '@/features/items/hooks/use-items';
import { t, tr, trUserText } from '@/i18n';
import { formatRelative } from '@/lib/format-time';
import { cn } from '@/utils/cn';

import type { AdminCommand } from '../api/moderation-api';
import type { ItemReportGroup } from '../utils/group-reports';

export type RunCommand = (title: string, message: string, cmd: AdminCommand) => void;

const SHOWN_REASONS = 3;

/** Một tin bị báo cáo: tin là gì, ai đăng, các lý do, và các cách xử lý hợp với trạng thái tin. */
export function ItemReportCard({
  group: g,
  busy,
  run,
}: {
  group: ItemReportGroup;
  busy: boolean;
  run: RunCommand;
}) {
  const categoryName = useCategoryName();
  const hidden = g.itemStatus === 'under_review';
  const removable = hidden || g.itemStatus === 'open'; // tin đang bàn giao hay đã đóng thì không gỡ
  const extra = g.reports.length - SHOWN_REASONS;
  const authorId = g.authorId;

  return (
    <Card className={cn(hidden && 'border-lost-300 dark:border-lost-800')}>
      <View className="flex-row flex-wrap items-center gap-2">
        {g.itemType ? <TypeBadge type={g.itemType} /> : null}
        {g.itemStatus ? <StatusBadge status={g.itemStatus} /> : null}
        <View className="flex-1" />
        <View className="rounded-full bg-danger-50 px-2.5 py-0.5 dark:bg-danger-950">
          <Text className="text-caption font-semibold text-danger-700 dark:text-danger-300">
            {t('{0} báo cáo', g.reports.length)}
          </Text>
        </View>
      </View>

      <View className="gap-1 pt-3">
        <Text className="text-label font-semibold text-stone-900 dark:text-stone-100">
          {g.itemCategory ? categoryName(g.itemCategory) : t('Tin')}
        </Text>
        {g.itemDescription ? (
          <Text numberOfLines={2} className="text-body text-stone-700 dark:text-stone-300">
            {g.itemDescription}
          </Text>
        ) : null}
        <Text className="text-caption text-stone-500 dark:text-stone-400">
          {t('Đăng bởi {0}', g.authorName ? trUserText(g.authorName) : t('người dùng'))}
        </Text>
      </View>

      <View className="mt-3 gap-2 rounded-md bg-stone-100 p-3 dark:bg-stone-800">
        {g.reports.slice(0, SHOWN_REASONS).map((r) => (
          <View key={r.id} className="gap-0.5">
            <Text className="text-body text-stone-800 dark:text-stone-200">“{tr(r.reason)}”</Text>
            <Text className="text-caption text-stone-500 dark:text-stone-400">
              {formatRelative(r.createdAt)}
            </Text>
          </View>
        ))}
        {extra > 0 ? (
          <Text className="text-caption font-medium text-stone-600 dark:text-stone-300">
            {t('và {0} báo cáo khác', extra)}
          </Text>
        ) : null}
      </View>

      <View className="flex-row flex-wrap gap-2 pt-3">
        <Button
          title={t('Xem tin')}
          variant="secondary"
          onPress={() => router.push({ pathname: '/items/[id]', params: { id: g.itemId } })}
        />
        <Button
          title={hidden ? t('Khôi phục tin') : t('Báo cáo sai')}
          variant="secondary"
          disabled={busy}
          onPress={() =>
            run(
              hidden ? t('Khôi phục tin?') : t('Bỏ qua các báo cáo?'),
              hidden
                ? t('Tin hiện lại cho mọi người và người đăng được báo.')
                : t('Tin giữ nguyên, các báo cáo này rời hàng chờ.'),
              { kind: 'restore', itemId: g.itemId },
            )
          }
        />
        {removable ? (
          <Button
            title={t('Gỡ tin')}
            variant="danger"
            disabled={busy}
            onPress={() =>
              run(t('Gỡ tin?'), t('Tin bị đóng, người đăng bị trừ 10 điểm uy tín và được báo.'), {
                kind: 'remove',
                itemId: g.itemId,
              })
            }
          />
        ) : null}
        {authorId ? (
          <Button
            title={t('Khóa người đăng')}
            variant="ghost-danger"
            disabled={busy}
            onPress={() =>
              run(
                t('Khóa {0}?', g.authorName ? trUserText(g.authorName) : t('người đăng')),
                t('Người này bị đăng xuất ngay và không dùng app được cho tới khi mở khóa.'),
                { kind: 'lock', userId: authorId },
              )
            }
          />
        ) : null}
      </View>
    </Card>
  );
}
