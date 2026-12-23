import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { useSelector } from 'react-redux';

import { selectIsRestored, selectIsSigningOut, selectToken } from '@/features/auth/auth-slice';
import { API_ROOT_URL, DEVICE_ENDPOINTS } from '@/constants/api';
import { canRegisterPush, createDeviceIdProvider, createPushRegistration } from '@/features/notifications/push-registration';
import { registerPushToken } from '@/features/notifications/push-service';
import { openNotificationSettings } from '@/features/notifications/notification-settings';
import { createNotificationReminder } from '@/features/notifications/notification-reminder';
import { preferences, StorageKeys } from '@/services/storage';
import { NotificationPermissionModal } from '@/components/notifications/notification-permission-modal';
import { installOrderNotificationHandler } from '@/features/notifications/order-confirmation-notifier';

const getDeviceId = createDeviceIdProvider({
  storage: preferences,
  key: StorageKeys.deviceId,
  createUuid: () => Crypto.randomUUID(),
});
const reminder = createNotificationReminder({ storage: preferences, key: StorageKeys.notificationReminder });

export function PushRegistrationGate({ ready = true }) {
  const token = useSelector(selectToken);
  const isSigningOut = useSelector(selectIsSigningOut);
  const isRestored = useSelector(selectIsRestored);
  const [permissionPrompt, setPermissionPrompt] = useState(null);
  const [settingsError, setSettingsError] = useState(null);
  const permissionResolver = useRef(null);
  const openingSettings = useRef(false);
  const dismissingPrompt = useRef(false);

  const finishPrompt = useCallback((accepted) => {
    const resolve = permissionResolver.current;
    permissionResolver.current = null;
    setPermissionPrompt(null);
    if (resolve) {
      resolve(accepted);
    }
  }, []);

  const handleDismiss = useCallback(async () => {
    if (dismissingPrompt.current || openingSettings.current) return;
    dismissingPrompt.current = true;
    try {
      await reminder.defer();
      finishPrompt(false);
    } finally {
      dismissingPrompt.current = false;
    }
  }, [finishPrompt]);

  const handleContinue = useCallback(async () => {
    if (openingSettings.current || dismissingPrompt.current) return;
    openingSettings.current = true;
    setSettingsError(null);
    try {
      await openNotificationSettings({
        platform: Platform.OS,
        packageName: Constants.expoConfig?.android?.package,
        linking: Linking,
      });
      await reminder.defer();
      finishPrompt(false);
    } catch {
      if (permissionResolver.current) setSettingsError('Could not open settings. Please open them from your device settings.');
    } finally {
      openingSettings.current = false;
    }
  }, [finishPrompt]);

  useEffect(() => {
    if (!ready) return undefined;
    if (!canRegisterPush(token, isSigningOut, Platform.OS)) {
      if (__DEV__) {
        const reason = Platform.OS === 'web' ? 'web is not supported' : isSigningOut ? 'sign-out in progress' : isRestored ? 'customer is signed out' : 'waiting for saved sign-in';
        console.log('[push] Registration skipped:', reason);
      }
      return undefined;
    }
    if (__DEV__) console.log('[push] Signed-in session detected. Starting registration on', Platform.OS);
    let notifications;
    try {
      notifications = require('expo-notifications');
    } catch {
      if (__DEV__) console.warn('[push] Notifications unavailable in this app build.');
      return undefined;
    }
    installOrderNotificationHandler(notifications);
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) {
      if (__DEV__) console.warn('[push] Expo project ID is not configured.');
      return undefined;
    }
    if (__DEV__) console.log('[push] Expo project ID:', projectId);
    const controller = new AbortController();
    const registration = createPushRegistration({
      notifications,
      platform: Platform.OS,
      projectId,
      getDeviceId,
      reminder,
      askPermission: ({ canAskAgain }) => {
        if (Platform.OS === 'ios' && canAskAgain) return Promise.resolve(true);
        return new Promise((resolve) => {
          permissionResolver.current = resolve;
          setSettingsError(null);
          setPermissionPrompt({ canAskAgain });
        });
      },
      register: ({ deviceId, pushToken }) => registerPushToken({ token, deviceId, pushToken, signal: controller.signal }),
      onDebug: (event, data) => {
        if (!__DEV__) return;
        if (event === 'permission') console.log('[push] Notification permission:', data.status, 'granted:', data.granted);
        if (event === 'permission-request') console.log('[push] Requesting notification permission.');
        if (event === 'permission-skipped') console.log('[push] Registration skipped: notification permission is', data.status);
        if (event === 'permission-cooldown') console.log('[push] Notification reminder deferred.');
        if (event === 'device') console.log('[push] Device ID:', data.deviceId);
        if (event === 'token-request') console.log('[push] Requesting Expo push token:', data.refreshed ? 'native token refreshed' : 'initial registration');
        if (event === 'token') console.log('[push] Expo push token:', data.pushToken);
        if (event === 'token-refresh') console.log('[push] Native push token changed; registering the refreshed token.');
        if (event === 'registering') console.log('[push] Sending POST to', `${API_ROOT_URL}${DEVICE_ENDPOINTS.pushToken}`, 'for device:', data.deviceId);
        if (event === 'registered') console.log('[push] Registration succeeded:', { deviceId: data.deviceId, status: data.status });
      },
      onError: (error, stage) => {
        if (__DEV__) console.warn('[push] Registration failed; will retry.', {
          stage,
          code: error?.code ?? null,
          status: error?.response?.status ?? null,
          errorType: error?.name ?? 'Error',
          diagnostic: getPushDiagnostic(error),
        });
      },
    });
    registration.sync();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') registration.resume();
    });
    return () => {
      registration.stop();
      controller.abort();
      subscription.remove();
      notifications.setNotificationHandler(null);
      if (permissionResolver.current) {
        permissionResolver.current(false);
        permissionResolver.current = null;
        setPermissionPrompt(null);
      }
    };
  }, [isRestored, isSigningOut, ready, token]);

  return (
    <NotificationPermissionModal
      error={settingsError}
      onContinue={handleContinue}
      onDismiss={handleDismiss}
      visible={Boolean(permissionPrompt)}
    />
  );
}

function getPushDiagnostic(error) {
  const message = String(error?.message ?? '');
  if (error?.code !== 'E_REGISTRATION_FAILED') return null;
  if (/Firebase Messaging instance|FirebaseApp.*not initialized/i.test(message)) return 'FIREBASE_NOT_INITIALIZED';
  for (const reason of ['SERVICE_NOT_AVAILABLE', 'FIS_AUTH_ERROR', 'AUTHENTICATION_FAILED', 'INVALID_SENDER', 'MISSING_INSTANCEID_SERVICE', 'TOO_MANY_REGISTRATIONS']) {
    if (message.includes(reason)) return reason;
  }
  return 'FCM_TOKEN_FAILED';
}
