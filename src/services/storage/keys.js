/**
 * Single source of truth for every persisted key.
 *
 * Keep all keys namespaced so we can tell app data apart from library data and
 * clear our own slice without touching anything else.
 *
 * Keys must match SecureStore's allowed pattern: alphanumeric, ".", "-", "_".
 */
const APP_PREFIX = 'ecom';

export const StorageKeys = {
  /** Atomic onboarding record: { version, completedAt }. */
  onboarding: `${APP_PREFIX}.onboarding`,

  /**
   * Optional email prefill for the login form. Non-sensitive, so it lives in
   * AsyncStorage. Never store the password alongside it.
   */
  rememberedEmail: `${APP_PREFIX}.auth.rememberedEmail`,
  deviceId: `${APP_PREFIX}.device.id`,
  notificationReminder: `${APP_PREFIX}.notifications.remindAfter`,
  orderNotification: (orderId) => `${APP_PREFIX}.notifications.order.${orderId}`,

  /**
   * Sensitive values only — never read these through `preferences`.
   * Reserved for the auth flow so the contract is defined up front.
   */
  auth: {
    accessToken: `${APP_PREFIX}.auth.accessToken`,
    refreshToken: `${APP_PREFIX}.auth.refreshToken`,
    session: `${APP_PREFIX}.auth.session`,
  },

  /** Base key for a namespaced cache bucket. */
  cache: (namespace) => `${APP_PREFIX}.cache.${namespace}`,
};
