/** A new channel is needed because Android keeps an existing channel's importance. */
export const ORDER_UPDATES_CHANNEL = 'order-updates';

export async function ensureOrderUpdatesChannel(notifications) {
  await notifications.setNotificationChannelAsync(ORDER_UPDATES_CHANNEL, {
    name: 'Order updates',
    importance: notifications.AndroidImportance.HIGH,
  });
}
