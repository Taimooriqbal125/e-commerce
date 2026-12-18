import { Redirect, Stack } from 'expo-router';
import { useSelector } from 'react-redux';

import { selectIsAuthenticated, selectIsRestored } from '@/features/auth/auth-slice';

export default function CustomerLayout() {
  const isRestored = useSelector(selectIsRestored);
  const isAuthenticated = useSelector(selectIsAuthenticated);

  // Also guards deep links / dev reloads that land directly on /customer.
  if (isRestored && !isAuthenticated) return <Redirect href="/login" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
