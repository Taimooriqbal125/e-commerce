import { useLocalSearchParams } from 'expo-router';

import { ScreenPlaceholder } from '@/components/screen-placeholder';

export default function AdminOrderDetailScreen() {
  const { id } = useLocalSearchParams();

  return (
    <ScreenPlaceholder title="Order Detail" path={`/admin/order/${id}`} description="Order details." />
  );
}
