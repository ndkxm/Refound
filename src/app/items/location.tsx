import { useLocalSearchParams } from 'expo-router';

import { LocationPicker } from '@/features/items/components/location-picker';

/** `/items/location?type=found|lost[&for=search]`: mở từ form đăng tin hoặc tab Tìm kiếm. */
export default function PickLocation() {
  const { type, for: target } = useLocalSearchParams<{ type?: string; for?: string }>();
  return (
    <LocationPicker type={type === 'lost' ? 'lost' : 'found'} forSearch={target === 'search'} />
  );
}
