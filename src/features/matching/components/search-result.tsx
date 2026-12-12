import { Text, View } from 'react-native';

import { ItemRow } from '@/features/items/components/item-row';
import { t, tr } from '@/i18n';
import type { GeoPoint, SearchResult as Result } from '@/types/api';
import { cn } from '@/utils/cn';

import { scoreLabel, type ScoreTone } from '../utils/score-label';

const bars: Record<ScoreTone, number> = { strong: 3, maybe: 2, weak: 1 };

/** Một kết quả tìm kiếm hoặc món có thể khớp: mức khớp (chữ + vạch), lý do khớp, rồi dòng tin như ở Khám phá. */
export function SearchResult({
  result,
  from,
}: {
  result: Pick<Result, 'item' | 'score' | 'reasons'>;
  from?: GeoPoint | null;
}) {
  const reasons = result.reasons.map((r) => tr(r));
  const label = scoreLabel(result.score);
  const filled = bars[label.tone];
  return (
    <View className="gap-2">
      <View
        accessible
        accessibilityLabel={t('Mức khớp: {0}. {1}', label.text, reasons.join(', '))}
        className="flex-row items-start gap-3 px-1"
      >
        <View className="flex-row items-center gap-1.5 pt-0.5">
          <View className="flex-row items-end gap-0.5">
            {[1, 2, 3].map((n) => (
              <View
                key={n}
                style={{ height: 4 + n * 3 }}
                className={cn(
                  'w-1 rounded-full',
                  n <= filled ? 'bg-stone-900 dark:bg-stone-100' : 'bg-stone-300 dark:bg-stone-700',
                )}
              />
            ))}
          </View>
          <Text className="text-label font-semibold text-stone-900 dark:text-stone-100">
            {label.text}
          </Text>
        </View>
        {reasons.length ? (
          <Text className="flex-1 pt-0.5 text-caption text-stone-500 dark:text-stone-400">
            {reasons.join(' · ')}
          </Text>
        ) : null}
      </View>
      <ItemRow item={result.item} from={from} />
    </View>
  );
}
