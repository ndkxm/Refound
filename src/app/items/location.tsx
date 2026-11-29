import { useLocalSearchParams } from 'expo-router';

import { LocationPicker } from '@/features/items/components/location-picker';

/** `/items/location?type=found|lost`: mở từ form đăng tin. */
export default function PickLocation() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  return <LocationPicker type={type === 'lost' ? 'lost' : 'found'} />;
}
