/**
 * Non-sensitive key/value storage.
 *
 * Backed by AsyncStorage (unencrypted) which also works on web through
 * localStorage. Use this for first-run flags, onboarding state, preferences and
 * caches — never for tokens, passwords or personal data. Those belong in
 * `secure-store.js`.
 *
 * The backend is resolved lazily on first use on purpose. AsyncStorage is a
 * native module, and an app binary built before it was installed throws while
 * the module is being evaluated. A top-level import would take the whole app
 * down before any try/catch could run; resolving on first use lets boot finish
 * and degrades to in-memory storage instead.
 *
 * Every read/write is defensive: storage failures degrade to null/false instead
 * of crashing the app.
 */
let backend = null;
let backendResolved = false;
let usingFallback = false;

function warn(message, error) {
  if (__DEV__) {
    console.warn(`[storage:preferences] ${message}`, error ?? '');
  }
}

function createMemoryBackend() {
  const store = new Map();

  return {
    async getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async setItem(key, value) {
      store.set(key, value);
    },
    async removeItem(key) {
      store.delete(key);
    },
    async multiRemove(keys) {
      keys.forEach((key) => store.delete(key));
    },
    async getAllKeys() {
      return Array.from(store.keys());
    },
    async clear() {
      store.clear();
    },
  };
}

function resolveBackend() {
  if (backendResolved) return backend;
  backendResolved = true;

  try {
    const asyncStorageModule = require('@react-native-async-storage/async-storage');
    backend = asyncStorageModule.default ?? asyncStorageModule;

    if (!backend) {
      throw new Error('AsyncStorage module resolved to an empty value.');
    }
  } catch (error) {
    usingFallback = true;
    backend = createMemoryBackend();
    warn(
      'AsyncStorage native module unavailable — using in-memory storage. Rebuild the native app to persist data.',
      error
    );
  }

  return backend;
}

/**
 * False when the native module is missing and values only live for the current
 * JS session. Useful for boot diagnostics / dev banners.
 */
function isPersistent() {
  resolveBackend();
  return !usingFallback;
}

async function get(key) {
  const storage = resolveBackend();

  try {
    return await storage.getItem(key);
  } catch (error) {
    warn(`Failed to read "${key}".`, error);
    return null;
  }
}

async function set(key, value) {
  if (typeof value !== 'string') {
    warn(`Refused to write a non-string value for "${key}".`);
    return false;
  }

  const storage = resolveBackend();

  try {
    await storage.setItem(key, value);
    return true;
  } catch (error) {
    warn(`Failed to write "${key}".`, error);
    return false;
  }
}

async function remove(key) {
  const storage = resolveBackend();

  try {
    await storage.removeItem(key);
    return true;
  } catch (error) {
    warn(`Failed to remove "${key}".`, error);
    return false;
  }
}

async function removeMany(keys) {
  if (!keys?.length) return true;

  const storage = resolveBackend();

  try {
    await storage.multiRemove(keys);
    return true;
  } catch (error) {
    warn('Failed to remove multiple keys.', error);
    return false;
  }
}

async function getAllKeys() {
  const storage = resolveBackend();

  try {
    return await storage.getAllKeys();
  } catch (error) {
    warn('Failed to list keys.', error);
    return [];
  }
}

async function getJSON(key, fallback = null) {
  const raw = await get(key);
  if (raw == null) return fallback;

  try {
    return JSON.parse(raw);
  } catch (error) {
    warn(`Corrupt JSON at "${key}" — removing it.`, error);
    await remove(key);
    return fallback;
  }
}

async function setJSON(key, value) {
  let raw;

  try {
    raw = JSON.stringify(value);
  } catch (error) {
    warn(`Value for "${key}" is not serializable.`, error);
    return false;
  }

  return set(key, raw);
}

async function clear() {
  const storage = resolveBackend();

  try {
    await storage.clear();
    return true;
  } catch (error) {
    warn('Failed to clear storage.', error);
    return false;
  }
}

export const preferences = {
  get,
  set,
  remove,
  removeMany,
  getAllKeys,
  getJSON,
  setJSON,
  clear,
  isPersistent,
};
