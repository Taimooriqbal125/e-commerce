import { ensureOrderUpdatesChannel, ORDER_UPDATES_CHANNEL } from './notification-channel.js';

export const ORDER_NOTIFICATION_TYPE = 'order_placed';

/** Best-effort self-push after a confirmed order; never changes checkout state. */
export function createOrderConfirmationNotifier({ notifications, platform, projectId, storage, orderKey, send }) {
  const inFlight = new Set();
  const sent = new Set();

  return async function notify(order) {
    if (!order || !projectId || platform === 'web') return { status: 'skipped' };
    const id = order.id == null ? null : String(order.id);
    const key = id ? orderKey(id) : null;
    if (key && (sent.has(key) || inFlight.has(key))) return { status: 'duplicate' };
    if (key) inFlight.add(key);
    try {
      if (key && await storage.get(key) === 'sent') {
        sent.add(key);
        return { status: 'duplicate' };
      }
      const permission = await notifications.getPermissionsAsync();
      if (!permission.granted || permission.status === 'denied') return { status: 'permission-denied' };
      if (platform === 'android') {
        await ensureOrderUpdatesChannel(notifications);
      }
      const token = (await notifications.getExpoPushTokenAsync({ projectId }))?.data;
      if (!token) throw new Error('Expo push token unavailable.');
      const ticket = await send({
        to: token,
        title: 'Order placed successfully',
        body: 'We’ve received your order. You can check its status in Order History.',
        sound: 'default',
        channelId: ORDER_UPDATES_CHANNEL,
        priority: 'high',
        data: { type: ORDER_NOTIFICATION_TYPE, ...(id ? { orderId: id } : {}) },
      });
      if (ticket?.status !== 'ok') {
        const error = new Error('Expo did not accept the order notification.');
        error.code = ticket?.details?.error ?? 'PUSH_REJECTED';
        throw error;
      }
      if (key) {
        sent.add(key);
        await storage.set(key, 'sent');
      }
      return { status: 'submitted' };
    } finally {
      if (key) inFlight.delete(key);
    }
  };
}

export function installOrderNotificationHandler(notifications) {
  notifications.setNotificationHandler({
    handleNotification: async () => {
      return {
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      };
    },
  });
}
