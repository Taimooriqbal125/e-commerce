/**
 * Public storage facade.
 *
 * - `preferences` — non-sensitive flags, preferences, caches (AsyncStorage).
 * - `secureStore` — secrets such as auth tokens (expo-secure-store).
 * - `createCache` — TTL cache built on preferences.
 * - `StorageKeys` — the only place keys should be defined.
 */
export { preferences } from './preferences';
export { secureStore } from './secure-store';
export { createCache } from './cache';
export { StorageKeys } from './keys';
