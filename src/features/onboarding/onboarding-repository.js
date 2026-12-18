/**
 * Onboarding persistence.
 *
 * One atomic record per install: `{ version, completedAt }` stored in
 * AsyncStorage. A record is only considered complete when it has a timestamp
 * AND a version at least as new as the current one.
 *
 * Bump `ONBOARDING_VERSION` whenever the slides change in a way that returning
 * users should see again; they will get onboarding exactly once more.
 */
import { StorageKeys, preferences } from '@/services/storage';

export const ONBOARDING_VERSION = 9;

/**
 * @returns {Promise<{ needsOnboarding: boolean, completedAt: string | null, version: number }>}
 */
export async function getOnboardingState() {
  const record = await preferences.getJSON(StorageKeys.onboarding);

  const version = Number(record?.version) || 0;
  const completedAt = typeof record?.completedAt === 'string' ? record.completedAt : null;
  const isComplete = completedAt != null && version >= ONBOARDING_VERSION;

  return {
    needsOnboarding: !isComplete,
    completedAt,
    version,
  };
}

/**
 * Persist that the user finished onboarding.
 * @returns {Promise<boolean>} true when the record was written.
 */
export async function completeOnboarding() {
  return preferences.setJSON(StorageKeys.onboarding, {
    version: ONBOARDING_VERSION,
    completedAt: new Date().toISOString(),
  });
}

/**
 * Forget onboarding so it is shown again on the next launch.
 * Useful for dev tools and a future "replay tutorial" action.
 * @returns {Promise<boolean>}
 */
export async function resetOnboarding() {
  return preferences.remove(StorageKeys.onboarding);
}
