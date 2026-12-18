/**
 * Profile API boundary.
 *
 * Screens dispatch slice thunks; this file is the only place that talks HTTP
 * for profile data. Errors use the same shape as auth errors so `error.details`
 * becomes inline field errors and generic failures become toast messages.
 */
import axios from 'axios';

import { API_BASE_URL, PROFILE_ENDPOINTS, REQUEST_TIMEOUT_MS } from '@/constants/api';
import {
  assertSuccessfulBody,
  AuthError,
  extractSuccessMessage,
  normalizeHttpError,
} from '@/features/auth/auth-service';

function bearerConfig(token) {
  return {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    timeout: REQUEST_TIMEOUT_MS,
  };
}

function normalizeText(value) {
  return (value ?? '').trim();
}

function normalizeProfile(payload) {
  const data = payload?.data ?? payload;

  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;

  return {
    id: data.id ?? null,
    name: normalizeText(data.name),
    email: normalizeText(data.email).toLowerCase(),
    phone: normalizeText(data.phone),
    delivery_address: normalizeText(data.delivery_address),
  };
}

export async function fetchProfile(token) {
  let response;

  try {
    response = await axios.get(`${API_BASE_URL}${PROFILE_ENDPOINTS.me}`, bearerConfig(token));
  } catch (error) {
    throw normalizeHttpError(error, {
      unauthorizedMessage: 'Please sign in again to view your profile.',
      fallbackMessage: 'Could not load your profile. Please try again.',
    });
  }

  const body = response?.data;
  assertSuccessfulBody(body, 'Could not load your profile. Please try again.');

  const profile = normalizeProfile(body);
  if (!profile) throw new AuthError('The server returned an invalid profile. Please try again.');

  return profile;
}

export async function updateProfile(token, values) {
  let response;

  try {
    response = await axios.patch(
      `${API_BASE_URL}${PROFILE_ENDPOINTS.me}`,
      {
        name: normalizeText(values.name),
        email: normalizeText(values.email).toLowerCase(),
        phone: normalizeText(values.phone),
        delivery_address: normalizeText(values.delivery_address),
      },
      bearerConfig(token)
    );
  } catch (error) {
    throw normalizeHttpError(error, {
      unauthorizedMessage: 'Please sign in again to update your profile.',
      fallbackMessage: 'Could not update your profile. Please try again.',
    });
  }

  const body = response?.data;
  assertSuccessfulBody(body, 'Could not update your profile. Please try again.');

  const profile = normalizeProfile(body);
  if (!profile) throw new AuthError('The server returned an invalid profile. Please try again.');

  return profile;
}

export async function changePassword(token, values) {
  let response;

  try {
    response = await axios.put(
      `${API_BASE_URL}${PROFILE_ENDPOINTS.password}`,
      {
        current_password: values.current_password ?? '',
        password: values.password ?? '',
        password_confirmation: values.password_confirmation ?? '',
      },
      bearerConfig(token)
    );
  } catch (error) {
    throw normalizeHttpError(error, {
      unauthorizedMessage: 'Please sign in again to change your password.',
      fallbackMessage: 'Could not update your password. Please try again.',
    });
  }

  const body = response?.data;
  assertSuccessfulBody(body, 'Could not update your password. Please try again.');

  return {
    message: extractSuccessMessage(
      body,
      'Password updated successfully. Please log in again.'
    ),
  };
}
