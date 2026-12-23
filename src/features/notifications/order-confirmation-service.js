import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { createOrderConfirmationNotifier } from '@/features/notifications/order-confirmation-notifier';
import { sendExpoPushNotification } from '@/features/notifications/expo-push-client';
import { preferences, StorageKeys } from '@/services/storage';

let notifier;

export async function notifyOrderPlaced(order) {
  try {
    if (Platform.OS === 'web') return;
    if (!notifier) {
      const notifications = require('expo-notifications');
      const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
      notifier = createOrderConfirmationNotifier({
        notifications,
        platform: Platform.OS,
        projectId,
        storage: preferences,
        orderKey: StorageKeys.orderNotification,
        send: sendExpoPushNotification,
      });
    }
    await notifier(order);
  } catch (error) {
    if (__DEV__) console.warn('[order-notification] Could not submit confirmation notification.', { code: error?.code ?? null });
  }
}
