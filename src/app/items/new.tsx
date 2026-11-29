import { useLocalSearchParams } from 'expo-router';

import { ItemForm } from '@/features/items/components/item-form';

/** `/items/new?type=found|lost` (08 §8.1). */
export default function NewItem() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  return <ItemForm type={type === 'lost' ? 'lost' : 'found'} />;
}
