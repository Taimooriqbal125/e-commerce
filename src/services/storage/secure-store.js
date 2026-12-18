/**
 * Sensitive key/value storage.
 *
 * Native: expo-secure-store — Android Keystore / iOS Keychain.
 * Web: SecureStore has no web implementation, so we fall back to localStorage.
 *      That is obfuscation, not encryption; treat it as a development
 *      convenience only.
 *
 * Use this for auth tokens and other secrets. First-run flags and caches belong
 * in `preferences.js` — Keychain data survives app uninstalls on iOS, which is
 * the wrong behaviour for an "onboarding seen" flag.
 *
 * Platform notes:
 * - Values are strings only; JSON-encode anything else via the helpers below.
 * - Keep payloads small (roughly 2 KB) — the underlying platforms may reject
 *   large values.
 */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const WEB_PREFIX = 'secure:';

let availabilityPromise = null;
let warnedAboutWebFallback = false;

function warn(message, error) {
  if (__DEV__) {
    console.warn(`[storage:secure] ${message}`, error ?? '');
  }
}

function isWeb() {
  return Platform.OS === 'web';
}

function getWebStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function warnWebFallback() {
  if (__DEV__ && !warnedAboutWebFallback) {
    warnedAboutWebFallback = true;
    warn(
      'expo-secure-store is unavailable on web; values are stored unencrypted in localStorage.'
    );
  }
}

async function isAvailable() {
  if (isWeb()) {
    return getWebStorage() != null;
  }

  if (!availabilityPromise) {
    availabilityPromise = SecureStore.isAvailableAsync().catch(() => false);
  }

  return availabilityPromise;
}

async function get(key) {
  if (isWeb()) {
    warnWebFallback();
    const storage = getWebStorage();
    if (!storage) return null;

    try {
      return storage.getItem(`${WEB_PREFIX}${key}`);
    } catch (error) {
      warn(`Failed to read "${key}" from localStorage.`, error);
      return null;
    }
  }

  try {
    return await SecureStore.getItemAsync(key);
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

  if (isWeb()) {
    warnWebFallback();
    const storage = getWebStorage();
    if (!storage) return false;

    try {
      storage.setItem(`${WEB_PREFIX}${key}`, value);
      return true;
    } catch (error) {
      warn(`Failed to write "${key}" to localStorage.`, error);
      return false;
    }
  }

  try {
    await SecureStore.setItemAsync(key, value);
    return true;
  } catch (error) {
    warn(`Failed to write "${key}".`, error);
    return false;
  }
}

async function remove(key) {
  if (isWeb()) {
    warnWebFallback();
    const storage = getWebStorage();
    if (!storage) return true;

    try {
      storage.removeItem(`${WEB_PREFIX}${key}`);
      return true;
    } catch (error) {
      warn(`Failed to remove "${key}" from localStorage.`, error);
      return false;
    }
  }

  try {
    await SecureStore.deleteItemAsync(key);
    return true;
  } catch (error) {
    warn(`Failed to remove "${key}".`, error);
    return false;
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

export const secureStore = {
  isAvailable,
  get,
  set,
  remove,
  getJSON,
  setJSON,
};
