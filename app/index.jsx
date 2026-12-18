import { Redirect } from 'expo-router';
import { useSelector } from 'react-redux';

import { useAppBootstrap } from '@/features/app/app-bootstrap';
import { resolvePostAuthRoute } from '@/features/auth/auth-routing';
import {
  selectAuthUser,
  selectIsAuthenticated,
  selectIsRestored,
} from '@/features/auth/auth-slice';

/**
 * Entry gate.
 *
 * - not onboarded    -> /welcome
 * - authenticated    -> the role-aware home route
 * - otherwise        -> /login
 */
export default function Index() {
  const { isLoading, needsOnboarding } = useAppBootstrap();
  const isRestored = useSelector(selectIsRestored);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectAuthUser);

  if (isLoading || !isRestored) {
    // The splash overlay covers this frame; don't render a half-resolved route.
    return null;
  }

  if (needsOnboarding) return <Redirect href="/welcome" />;
  if (isAuthenticated) return <Redirect href={resolvePostAuthRoute(user)} />;
  return <Redirect href="/login" />;
}
