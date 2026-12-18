/**
 * Auth boundary for the app.
 *
 * Screens never talk to HTTP directly: they call these functions and handle
 * `AuthError`s. Tokens are persisted through `secureStore` (see
 * `StorageKeys.auth`) — never through `preferences` and never in component
 * state that outlives the session.
 */
import axios from 'axios';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { API_BASE_URL, AUTH_ENDPOINTS, REQUEST_TIMEOUT_MS } from '@/constants/api';
import { secureStore, StorageKeys } from '@/services/storage';

export class AuthError extends Error {
  constructor(message, field = null, fieldErrors = {}) {
    super(message);
    this.name = 'AuthError';
    this.field = field;
    this.fieldErrors = fieldErrors;
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s()-]{7,20}$/;
const MIN_PASSWORD_LENGTH = 8;
const TOKEN_KEYS = ['token', 'access_token', 'accessToken', 'auth_token', 'authToken'];
const TOKEN_TYPE_KEYS = ['token_type', 'tokenType'];
const REFRESH_TOKEN_KEYS = ['refresh_token', 'refreshToken'];

function normalizeEmail(email) {
  return (email ?? '').trim().toLowerCase();
}

function normalizeText(value) {
  return (value ?? '').trim();
}

function pickString(source, keys) {
  for (const key of keys) {
    const value = source?.[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

function toMessage(value) {
  if (typeof value === 'string') return value.trim() || null;
  if (Array.isArray(value)) {
    const messages = value.map(toMessage).filter(Boolean);
    return messages.length > 0 ? messages.join(' ') : null;
  }
  return null;
}

function normalizeFieldErrors(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};

  const errors = {};
  for (const [field, value] of Object.entries(raw)) {
    const message = toMessage(value);
    if (message) errors[field] = message;
  }
  return errors;
}

/**
 * The provider returns errors as `{ error: { code, message, details } }`, where
 * `details` maps field names to arrays of messages. Older/alternate shapes
 * (`errors`, top-level `message`) remain supported as fallbacks.
 */
export function getApiErrorParts(data) {
  const apiError = data?.error && typeof data.error === 'object' ? data.error : null;

  const fieldErrors = normalizeFieldErrors(
    apiError?.details ?? data?.details ?? data?.errors ?? apiError?.errors
  );
  const message =
    toMessage(apiError?.message) ?? toMessage(data?.message) ?? toMessage(data?.error);

  return { fieldErrors, message };
}

function responseObjects(payload) {
  const objects = [];
  const add = (value) => {
    if (value && typeof value === 'object' && !Array.isArray(value) && !objects.includes(value)) {
      objects.push(value);
    }
  };

  add(payload);
  add(payload?.data);
  add(payload?.data?.data);
  add(payload?.result);
  return objects;
}

/**
 * Password-reset success bodies were not specified by the provider. Accept any
 * 2xx and pull a display message from the common shapes, falling back to safe
 * copy rather than guessing at tokens or user data.
 */
export function extractSuccessMessage(payload, fallback) {
  for (const object of responseObjects(payload)) {
    const message = toMessage(object.message) ?? toMessage(object.detail);
    if (message) return message;
  }
  return fallback;
}

function extractSession(payload) {
  let token = null;
  let tokenType = null;
  let refreshToken = null;
  let user = null;

  for (const object of responseObjects(payload)) {
    token = token ?? pickString(object, TOKEN_KEYS);
    tokenType = tokenType ?? pickString(object, TOKEN_TYPE_KEYS);
    refreshToken = refreshToken ?? pickString(object, REFRESH_TOKEN_KEYS);

    const candidate = object.user ?? object.customer;
    if (!user && candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
      user = candidate;
    }
  }

  return { token, tokenType, refreshToken, user };
}

function getDeviceName() {
  return normalizeText(Device.deviceName) || normalizeText(Device.modelName) || `${Platform.OS} device`;
}

async function persistSession({ token, tokenType, refreshToken, user }) {
  if (token) await secureStore.set(StorageKeys.auth.accessToken, token);
  if (refreshToken) await secureStore.set(StorageKeys.auth.refreshToken, refreshToken);

  if (token || refreshToken) {
    await secureStore.setJSON(StorageKeys.auth.session, {
      userId: user?.id ?? null,
      tokenType: tokenType ?? 'Bearer',
      user: user ?? null,
      createdAt: new Date().toISOString(),
    });
  }
}

async function clearStoredSession() {
  await Promise.all([
    secureStore.remove(StorageKeys.auth.accessToken),
    secureStore.remove(StorageKeys.auth.refreshToken),
    secureStore.remove(StorageKeys.auth.session),
  ]);
}

/**
 * Rebuilds the in-memory session on app boot. There is no "current user"
 * endpoint yet, so a stored token is trusted; a stale session record with no
 * token is cleared.
 */
export async function restoreSession() {
  const token = await secureStore.get(StorageKeys.auth.accessToken);

  if (!token) {
    await clearStoredSession();
    return null;
  }

  const [session, refreshToken] = await Promise.all([
    secureStore.getJSON(StorageKeys.auth.session),
    secureStore.get(StorageKeys.auth.refreshToken),
  ]);

  return {
    token,
    tokenType: session?.tokenType ?? 'Bearer',
    user: session?.user ?? null,
    refreshToken: refreshToken ?? null,
  };
}

/**
 * Clears every persisted auth value. The server call is best-effort: even if
 * it fails, the local session is removed so the user is never stuck signed in.
 */
export async function signOut() {
  const token = await secureStore.get(StorageKeys.auth.accessToken);
  let remoteFailed = false;

  if (token) {
    try {
      await axios.post(
        `${API_BASE_URL}${AUTH_ENDPOINTS.logout}`,
        null,
        {
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          timeout: REQUEST_TIMEOUT_MS,
        }
      );
    } catch {
      remoteFailed = true;
    }
  }

  await clearStoredSession();

  return { remoteFailed };
}

/**
 * HTTP failures are normalized into `AuthError` so screens never inspect axios
 * responses. `context` supplies the operation-specific fallback copy.
 */
export function normalizeHttpError(error, context) {
  const {
    unauthorizedMessage = 'You are not authorized to continue.',
    fallbackMessage = 'Something went wrong. Please try again.',
  } = context ?? {};

  const status = error?.response?.status;
  const data = error?.response?.data;

  if (!error?.response) {
    if (error?.code === 'ECONNABORTED') {
      return new AuthError('The request timed out. Please try again.');
    }
    if (error?.request) {
      return new AuthError('Unable to reach the server. Check your connection and try again.');
    }
    return new AuthError('Something went wrong. Please try again.');
  }

  const { fieldErrors, message } = getApiErrorParts(data);

  if ((status === 400 || status === 422) && Object.keys(fieldErrors).length > 0) {
    const firstField = Object.keys(fieldErrors)[0];
    return new AuthError(fieldErrors[firstField], firstField, fieldErrors);
  }

  if (status === 401 || status === 403) {
    return new AuthError(message ?? unauthorizedMessage, null, fieldErrors);
  }

  if (status >= 500) {
    return new AuthError(
      'The server is unavailable right now. Please try again later.',
      null,
      fieldErrors
    );
  }

  return new AuthError(message ?? fallbackMessage, null, fieldErrors);
}

/**
 * Returns a field -> message map. Empty object means valid.
 */
export function validateCredentials({ email, password }) {
  const errors = {};
  const trimmedEmail = normalizeEmail(email);

  if (!trimmedEmail) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Enter your password.';
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  return errors;
}

/**
 * Returns a field -> message map for the forgot-password form.
 */
export function validateForgotPassword({ email }) {
  const errors = {};
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(normalizedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  return errors;
}

/**
 * Returns a field -> message map for the reset-password form.
 */
export function validateResetPassword({ email, code, password, password_confirmation }) {
  const errors = validateForgotPassword({ email });
  const trimmedCode = normalizeText(code);

  if (!trimmedCode) {
    errors.code = 'Enter the reset code.';
  } else if (!/^\d{4,8}$/.test(trimmedCode)) {
    errors.code = 'Enter a valid reset code.';
  }

  if (!password) {
    errors.password = 'Create a new password.';
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (!password_confirmation) {
    errors.password_confirmation = 'Confirm your new password.';
  } else if (password !== password_confirmation) {
    errors.password_confirmation = 'Passwords do not match.';
  }

  return errors;
}

/**
 * Returns a field -> message map for the registration form.
 */
export function validateRegistration(values) {
  const errors = {};
  const name = normalizeText(values.name);
  const phone = normalizeText(values.phone);
  const email = normalizeEmail(values.email);
  const password = values.password ?? '';
  const passwordConfirmation = values.password_confirmation ?? '';
  const deliveryAddress = normalizeText(values.delivery_address);

  if (!name) {
    errors.name = 'Enter your full name.';
  } else if (name.length < 2) {
    errors.name = 'Name is too short.';
  }

  if (!phone) {
    errors.phone = 'Enter your phone number.';
  } else if (!PHONE_PATTERN.test(phone)) {
    errors.phone = 'Enter a valid phone number.';
  }

  if (!email) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Create a password.';
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (!passwordConfirmation) {
    errors.password_confirmation = 'Confirm your password.';
  } else if (password !== passwordConfirmation) {
    errors.password_confirmation = 'Passwords do not match.';
  }

  if (!deliveryAddress) {
    errors.delivery_address = 'Enter your delivery address.';
  }

  if (!values.agreeTerms) {
    errors.agreeTerms = 'You must agree to the Terms of Service and Privacy Policy.';
  }

  return errors;
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}

export function assertSuccessfulBody(body, fallbackMessage) {
  if (!body || typeof body !== 'object') return;
  if (!(body.status === false || body.success === false || Boolean(body.error))) return;

  const { fieldErrors, message } = getApiErrorParts(body);
  const firstField = Object.keys(fieldErrors)[0] ?? null;
  throw new AuthError(
    fieldErrors[firstField] ?? message ?? fallbackMessage,
    firstField,
    fieldErrors
  );
}

const PUBLIC_REQUEST_CONFIG = {
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
  timeout: REQUEST_TIMEOUT_MS,
};

/**
 * Requests a password-reset code. No session is created here.
 */
export async function requestPasswordReset({ email }) {
  let response;

  try {
    response = await axios.post(
      `${API_BASE_URL}${AUTH_ENDPOINTS.forgotPassword}`,
      { email: normalizeEmail(email) },
      PUBLIC_REQUEST_CONFIG
    );
  } catch (error) {
    throw normalizeHttpError(error, {
      unauthorizedMessage: 'Unable to request a reset code for that email.',
      fallbackMessage: 'Could not send the reset code. Please try again.',
    });
  }

  const body = response?.data;
  assertSuccessfulBody(body, 'Could not send the reset code. Please try again.');

  return {
    message: extractSuccessMessage(
      body,
      "If an account exists for that email, we've sent a reset code."
    ),
  };
}

/**
 * Confirms a reset code and sets a new password. No session is created here.
 */
export async function resetPassword({ email, code, password, password_confirmation }) {
  let response;

  try {
    response = await axios.post(
      `${API_BASE_URL}${AUTH_ENDPOINTS.resetPassword}`,
      {
        email: normalizeEmail(email),
        code: normalizeText(code),
        password: password ?? '',
        password_confirmation: password_confirmation ?? '',
      },
      PUBLIC_REQUEST_CONFIG
    );
  } catch (error) {
    throw normalizeHttpError(error, {
      unauthorizedMessage: 'Unable to reset the password for that email.',
      fallbackMessage: 'Could not reset your password. Please try again.',
    });
  }

  const body = response?.data;
  assertSuccessfulBody(body, 'Could not reset your password. Please try again.');

  return {
    message: extractSuccessMessage(body, 'Password reset successfully. Please sign in.'),
  };
}

/**
 * Signs in an existing customer against the real API.
 *
 * Success is `{ token, token_type, customer }`. Validation failures arrive as
 * `{ error: { code, message, details } }` — for login the provider reports
 * invalid credentials under `details.email` ("Invalid login details.").
 */
export async function signIn({ email, password }) {
  const payload = {
    email: normalizeEmail(email),
    password: password ?? '',
  };

  let response;
  try {
    response = await axios.post(`${API_BASE_URL}${AUTH_ENDPOINTS.login}`, payload, {
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      timeout: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    throw normalizeHttpError(error, {
      unauthorizedMessage: 'Invalid email or password.',
      fallbackMessage: 'Could not sign in. Please try again.',
    });
  }

  const body = response?.data;

  if (
    body &&
    typeof body === 'object' &&
    (body.status === false || body.success === false || Boolean(body.error))
  ) {
    const { fieldErrors, message } = getApiErrorParts(body);
    const firstField = Object.keys(fieldErrors)[0] ?? null;
    throw new AuthError(
      fieldErrors[firstField] ?? message ?? 'Could not sign in. Please try again.',
      firstField,
      fieldErrors
    );
  }

  const session = extractSession(body);

  if (!session.token) {
    throw new AuthError('The server returned an invalid response. Please try again.');
  }

  await persistSession(session);

  return {
    user: session.user ?? { id: null, email: payload.email },
    token: session.token,
    tokenType: session.tokenType,
    refreshToken: session.refreshToken,
  };
}

/**
 * Registers a new customer against the real API.
 *
 * Success is `{ token, token_type, customer }`, but registration does NOT
 * establish a session — the user signs in explicitly before reaching home.
 * Validation failures arrive as `{ error: { code, message, details } }` and are
 * normalized into `AuthError.fieldErrors` so screens never parse HTTP bodies.
 */
export async function register(values) {
  const payload = {
    name: normalizeText(values.name),
    email: normalizeEmail(values.email),
    phone: normalizeText(values.phone),
    delivery_address: normalizeText(values.delivery_address),
    password: values.password ?? '',
    password_confirmation: values.password_confirmation ?? '',
    device_name: getDeviceName(),
  };

  let response;
  try {
    response = await axios.post(`${API_BASE_URL}${AUTH_ENDPOINTS.register}`, payload, {
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      timeout: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    throw normalizeHttpError(error, {
      unauthorizedMessage: 'You are not authorized to create an account.',
      fallbackMessage: 'Could not create your account. Please try again.',
    });
  }

  const body = response?.data;

  if (
    body &&
    typeof body === 'object' &&
    (body.status === false || body.success === false || Boolean(body.error))
  ) {
    const { fieldErrors, message } = getApiErrorParts(body);
    const firstField = Object.keys(fieldErrors)[0] ?? null;
    throw new AuthError(
      message ?? fieldErrors[firstField] ?? 'Could not create your account.',
      firstField,
      fieldErrors
    );
  }

  const session = extractSession(body);

  // The API returns a token here, but sign-in remains the only session creator.
  return {
    user: session.user ?? {
      id: null,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      delivery_address: payload.delivery_address,
    },
    token: session.token,
    tokenType: session.tokenType,
    refreshToken: session.refreshToken,
  };
}
