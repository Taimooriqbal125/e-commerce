import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';

import { createOrderConfirmationNotifier, installOrderNotificationHandler } from '../src/features/notifications/order-confirmation-notifier.js';
import { createCheckoutSubmission } from '../src/features/orders/checkout-submission.js';

const { sendExpoPushNotification } = await import('../src/features/notifications/expo-push-client.js');

function createDependencies() {
  const entries = new Map();
  const messages = [];
  const channels = [];
  const notifications = {
    AndroidImportance: { HIGH: 4 },
    getPermissionsAsync: async () => ({ granted: true, status: 'granted' }),
    setNotificationChannelAsync: async (...args) => { channels.push(args); },
    getExpoPushTokenAsync: async () => ({ data: 'ExpoPushToken[mock]' }),
  };
  const storage = { get: async (key) => entries.get(key) ?? null, set: async (key, value) => { entries.set(key, value); return true; } };
  return { notifications, storage, entries, messages, channels,
    options: { notifications, storage, platform: 'android', projectId: 'project', orderKey: (id) => `order:${id}`,
      send: async (message) => { messages.push(message); return { status: 'ok', id: 'ticket' }; } } };
}

test('confirmed order submits an Expo push with suitable wording and avoids replay duplicates', async () => {
  const dependencies = createDependencies();
  const notify = createOrderConfirmationNotifier(dependencies.options);
  assert.deepEqual(await notify({ id: 901, status: 'pending' }), { status: 'submitted' });
  assert.equal(dependencies.messages.length, 1);
  assert.deepEqual(dependencies.messages[0], {
    to: 'ExpoPushToken[mock]', title: 'Order placed successfully',
    body: 'We’ve received your order. You can check its status in Order History.',
    sound: 'default', channelId: 'order-updates', priority: 'high', data: { type: 'order_placed', orderId: '901' },
  });
  assert.deepEqual(dependencies.channels[0], ['order-updates', { name: 'Order updates', importance: 4 }]);
  const afterRestart = createOrderConfirmationNotifier(dependencies.options);
  assert.deepEqual(await afterRestart({ id: 901, replayed: true }), { status: 'duplicate' });
  assert.equal(dependencies.messages.length, 1);
});

test('no push is sent for denied permission or a failed order', async () => {
  const dependencies = createDependencies();
  dependencies.notifications.getPermissionsAsync = async () => ({ granted: false, status: 'denied' });
  const notify = createOrderConfirmationNotifier(dependencies.options);
  assert.deepEqual(await notify({ id: 901 }), { status: 'permission-denied' });
  const checkout = createCheckoutSubmission({ createKey: () => 'key', submit: async () => { throw new Error('Order failed'); } });
  await assert.rejects(async () => { const order = await checkout.submit({}); await notify(order); }, /Order failed/);
  assert.equal(dependencies.messages.length, 0);
});

test('Expo ticket failure is not recorded as a successful notification', async () => {
  const dependencies = createDependencies();
  dependencies.options.send = async () => ({ status: 'error', details: { error: 'InvalidCredentials' } });
  const notify = createOrderConfirmationNotifier(dependencies.options);
  await assert.rejects(notify({ id: 901 }), { code: 'InvalidCredentials' });
  assert.equal(dependencies.entries.size, 0);
});

test('Expo client sends the confirmation to the push service and reads its ticket', async () => {
  const original = axios.post;
  let request;
  axios.post = async (url, body, config) => { request = { url, body, config }; return { data: { data: { status: 'ok', id: 'ticket' } } }; };
  try {
    assert.equal((await sendExpoPushNotification({ to: 'ExpoPushToken[mock]' })).status, 'ok');
    assert.equal(request.url, 'https://exp.host/--/api/v2/push/send');
    assert.equal(request.config.headers['Content-Type'], 'application/json');
    assert.deepEqual(request.body, { to: 'ExpoPushToken[mock]' });
  } finally { axios.post = original; }
});

test('foreground presentation displays push notifications with sound', async () => {
  let handler;
  installOrderNotificationHandler({ setNotificationHandler: (value) => { handler = value; } });
  const shown = await handler.handleNotification({ request: { content: { data: { type: 'order_placed' } } } });
  const other = await handler.handleNotification({ request: { content: { data: {} } } });
  assert.equal(shown.shouldShowBanner, true);
  assert.equal(shown.shouldShowList, true);
  assert.equal(shown.shouldPlaySound, true);
  assert.equal(other.shouldShowBanner, true);
  assert.equal(other.shouldShowList, true);
});
