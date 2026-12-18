import { useLocalSearchParams } from 'expo-router';

import { ScreenPlaceholder } from '@/components/screen-placeholder';

export default function SuperAdminRestaurantDetailScreen() {
  const { id } = useLocalSearchParams();

  return (
    <ScreenPlaceholder
      title="Restaurant Detail"
      path={`/super-admin/restaurant/${id}`}
      description="Restaurant management."
    />
  );
}
