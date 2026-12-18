import { useLocalSearchParams } from 'expo-router';

import { ScreenPlaceholder } from '@/components/screen-placeholder';

export default function RestaurantScreen() {
  const { id } = useLocalSearchParams();

  return (
    <ScreenPlaceholder title="Restaurant" path={`/customer/restaurant/${id}`} description="Menu and details." />
  );
}
