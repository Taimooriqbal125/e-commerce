/**
 * App boot state.
 *
 * Resolves the flags needed before the first screen renders (currently
 * onboarding, later auth session + role) and shares them through context.
 *
 * Storage reads happen once per launch; afterwards the values are kept in
 * memory and written through when they change.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
  completeOnboarding as persistCompleteOnboarding,
  getOnboardingState,
  resetOnboarding as persistResetOnboarding,
} from '@/features/onboarding/onboarding-repository';

const AppBootstrapContext = createContext(null);

export function AppBootstrapProvider({ children }) {
  const [isLoading, setIsLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(true);

  useEffect(() => {
    let active = true;

    getOnboardingState()
      .then((state) => {
        if (active) setNeedsOnboarding(state.needsOnboarding);
      })
      .catch((error) => {
        // Fail safe: if we cannot read storage, show onboarding.
        if (__DEV__) console.warn('[app-bootstrap] Could not read onboarding state.', error);
        if (active) setNeedsOnboarding(true);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const completeOnboarding = useCallback(async () => {
    // Update memory first so navigation is never blocked by a slow write.
    setNeedsOnboarding(false);

    const saved = await persistCompleteOnboarding();
    if (!saved && __DEV__) {
      console.warn('[app-bootstrap] Onboarding completion was not persisted.');
    }

    return saved;
  }, []);

  const resetOnboarding = useCallback(async () => {
    setNeedsOnboarding(true);
    return persistResetOnboarding();
  }, []);

  const value = useMemo(
    () => ({
      isLoading,
      needsOnboarding,
      completeOnboarding,
      resetOnboarding,
    }),
    [isLoading, needsOnboarding, completeOnboarding, resetOnboarding]
  );

  return <AppBootstrapContext.Provider value={value}>{children}</AppBootstrapContext.Provider>;
}

export function useAppBootstrap() {
  const context = useContext(AppBootstrapContext);

  if (!context) {
    throw new Error('useAppBootstrap must be used within an AppBootstrapProvider.');
  }

  return context;
}
