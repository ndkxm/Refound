import { useLocalSearchParams } from 'expo-router';

import { Header, Screen } from '@/components/ui';
import { ItemDetailView } from '@/features/items/components/item-detail';
import { useItem } from '@/features/items/hooks/use-items';
import { t } from '@/i18n';

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = useItem(id);

  if (!item.data) {
    return (
      <>
        <Header title={t('Chi tiết tin')} />
        <Screen
          edges={['bottom']}
          loading={item.isPending}
          error={item.error}
          onRetry={() => void item.refetch()}
        />
      </>
    );
  }
  return <ItemDetailView item={item.data} />;
}
