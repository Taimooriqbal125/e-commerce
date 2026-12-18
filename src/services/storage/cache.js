/**
 * Small TTL cache built on top of `preferences`.
 *
 * Values are stored as `{ v, value, expiresAt }` under
 * `ecom.cache.<namespace>.<key>`. An entry with `expiresAt = 0` never expires.
 *
 * This is a convenience for data that can be refetched (API responses, lists,
 * flags). Do not cache secrets here.
 */
import { preferences } from './preferences';
import { StorageKeys } from './keys';

const ENVELOPE_VERSION = 1;

export function createCache({ namespace, ttlMs = 0 } = {}) {
  if (!namespace) {
    throw new Error('createCache requires a namespace.');
  }

  const fullKey = (key) => StorageKeys.cache(`${namespace}.${key}`);
  const prefix = `${StorageKeys.cache(namespace)}.`;

  async function get(key) {
    const entry = await preferences.getJSON(fullKey(key));

    if (!entry || entry.v !== ENVELOPE_VERSION) {
      return null;
    }

    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      await preferences.remove(fullKey(key));
      return null;
    }

    return entry.value ?? null;
  }

  async function set(key, value, options = {}) {
    const ttl = options.ttlMs ?? ttlMs;

    return preferences.setJSON(fullKey(key), {
      v: ENVELOPE_VERSION,
      value,
      expiresAt: ttl > 0 ? Date.now() + ttl : 0,
    });
  }

  async function remove(key) {
    return preferences.remove(fullKey(key));
  }

  async function clear() {
    const keys = await preferences.getAllKeys();
    const bucketKeys = keys.filter((key) => key.startsWith(prefix));

    return preferences.removeMany(bucketKeys);
  }

  async function has(key) {
    return (await get(key)) != null;
  }

  return { get, set, remove, clear, has };
}
