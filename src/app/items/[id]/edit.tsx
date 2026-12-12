import { useLocalSearchParams } from 'expo-router';

import { Header, Screen } from '@/components/ui';
import { EditItemForm } from '@/features/items/components/edit-item-form';
import { useItem, useItemSecret } from '@/features/items/hooks/use-items';
import { t } from '@/i18n';

/** `/items/[id]/edit`: chủ tin sửa tin đang mở (FR-ITEM-05). */
export default function EditItem() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = useItem(id);
  const owner = item.data && 'exactLocation' in item.data ? item.data : null;
  const needsSecret = owner?.type === 'found';
  const secret = useItemSecret(id, needsSecret);

  if (owner && (!needsSecret || secret.data)) {
    return <EditItemForm item={owner} secret={secret.data ?? null} />;
  }
  const notOwner = item.data && !owner ? new Error(t('Bạn chỉ sửa được tin của mình.')) : null;
  const failed = item.error ?? secret.error ?? notOwner;
  return (
    <>
      <Header title={t('Sửa tin')} back="close" />
      <Screen
        edges={['bottom']}
        loading={!failed}
        error={failed}
        onRetry={notOwner ? undefined : () => void (item.error ? item.refetch() : secret.refetch())}
      />
    </>
  );
}
