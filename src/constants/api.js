/**
 * API endpoints.
 *
 * The provider uses an app key as a path segment. Keep it here rather than in
 * screens so every feature shares one base and it can be moved to env config
 * later without touching callers.
 *
 * Tokens are never stored here — see `src/services/storage/secure-store.js`.
 */
const APP_KEY = 'f71f9557-bd1e-4bb4-ab47-4ced95af0a9a';

export const API_ROOT_URL = 'https://irest.lasanimedia.center/api/v1';
export const API_BASE_URL = `${API_ROOT_URL}/app/${APP_KEY}`;

export const DEVICE_ENDPOINTS = { pushToken: '/devices/push-token' };

export const AUTH_ENDPOINTS = {
  register: '/register',
  login: '/login',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  logout: '/logout',
};

export const PROFILE_ENDPOINTS = {
  me: '/me',
  password: '/me/password',
};

export const CATALOG_ENDPOINTS = {
  catalog: '/catalog',
  menuItem: (id) => `/menu-items/${encodeURIComponent(id)}`,
};

export const ORDER_ENDPOINTS = {
  quote: '/orders/quote',
  create: '/orders',
  list: '/orders',
};

export const REQUEST_TIMEOUT_MS = 15000;
