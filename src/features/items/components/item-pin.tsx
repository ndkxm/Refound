import { View } from 'react-native';

import { Icon, useThemeColors } from '@/components/ui';
import type { ItemType } from '@/types/api';
import { cn } from '@/utils/cn';

/** Ghim tin trên bản đồ: tròn màu theo loại, viền trắng, to lên khi đang chọn. */
export function ItemPin({ type, selected }: { type: ItemType; selected?: boolean }) {
  const theme = useThemeColors();
  const size = selected ? 40 : 30;
  return (
    <View
      style={{ width: size, height: size }}
      className={cn(
        'items-center justify-center rounded-full border-2 border-white shadow-md shadow-stone-900/30 dark:border-stone-950',
        type === 'found' ? 'bg-brand-700 dark:bg-brand-300' : 'bg-lost-700 dark:bg-lost-300',
      )}
    >
      <Icon
        name={type === 'found' ? 'package' : 'help'}
        size={selected ? 20 : 15}
        color={theme.onSolid}
        strokeWidth={2.25}
      />
    </View>
  );
}
