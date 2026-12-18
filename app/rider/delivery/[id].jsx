import { useLocalSearchParams } from 'expo-router';

import { ScreenPlaceholder } from '@/components/screen-placeholder';

export default function RiderDeliveryDetailScreen() {
  const { id } = useLocalSearchParams();

  return (
    <ScreenPlaceholder
      title="Delivery"
      path={`/rider/delivery/${id}`}
      description="Delivery route and status."
    />
  );
}
