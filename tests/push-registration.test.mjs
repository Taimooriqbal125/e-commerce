import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';

import { canRegisterPush, createDeviceIdProvider, createPushRegistration } from '../src/features/notifications/push-registration.js';
import { openNotificationSettings } from '../src/features/notifications/notification-settings.js';
import { createNotificationReminder, NOTIFICATION_REMINDER_MS } from '../src/features/notifications/notification-reminder.js';

const { registerPushToken } = await import('../src/features/notifications/push-service.js');

function storage() {
  const data = new Map();
  return { isPersistent: () => true, get: async (key) => data.get(key) ?? null,
    set: async (key, value) => { data.set(key, value); return true; } };
}

function notifications(granted = true) {
  let listener;
  return {
    AndroidImportance: { HIGH: 4 },
    setNotificationChannelAsync: async () => {},
    getPermissionsAsync: async () => ({ granted, status: granted ? 'granted' : 'denied' }),
    getExpoPushTokenAsync: async ({ devicePushToken }) => ({ data: `ExpoPushToken[${devicePushToken?.data ?? 'initial'}]` }),
    addPushTokenListener: (callback) => { listener = callback; return { remove: () => { listener = null; } }; },
    refresh: (value) => listener?.({ type: 'android', data: value }),
  };
}

test('signed-out and signing-out sessions never start registration', () => {
  assert.equal(canRegisterPush(null, false, 'android'), false);
  assert.equal(canRegisterPush('token', true, 'ios'), false);
  assert.equal(canRegisterPush('token', false, 'web'), false);
  assert.equal(canRegisterPush('token', false, 'android'), true);
});

test('Android creates the high-importance order channel before checking permission', async () => {
  const steps = [];
  const native = notifications(false);
  native.setNotificationChannelAsync = async (id, config) => { steps.push({ id, config }); };
  native.getPermissionsAsync = async () => { steps.push('permission'); return { granted: false, status: 'denied' }; };
  const registration = createPushRegistration({ notifications: native, platform: 'android', projectId: 'project',
    getDeviceId: async () => 'id', register: async () => {} });
  await registration.sync();
  registration.stop();
  assert.deepEqual(steps, [
    { id: 'order-updates', config: { name: 'Order updates', importance: 4 } },
    'permission',
  ]);
});

test('device registration does not use nonpersistent or failed storage', async () => {
  const getId = createDeviceIdProvider({ storage: { isPersistent: () => false }, key: 'device', createUuid: () => 'id' });
  await assert.rejects(getId(), /storage/);
});

test('registers correct URL, bearer and body; reuses UUID after restart and refresh', async () => {
  const oldPost = axios.post;
  const requests = [];
  axios.post = async (url, body, config) => { requests.push({ url, body, config }); return { status: 200 }; };
  const store = storage();
  const debugEvents = [];
  let uuids = 0;
  const makeId = () => createDeviceIdProvider({ storage: store, key: 'device', createUuid: () => `uuid-${++uuids}` });
  const native = notifications();
  const create = (getDeviceId) => createPushRegistration({
    notifications: native, platform: 'android', projectId: 'project', getDeviceId,
    register: ({ deviceId, pushToken }) => registerPushToken({ token: 'customer-token', deviceId, pushToken }),
    onDebug: (event, data) => debugEvents.push({ event, data }),
  });
  try {
    const first = create(makeId());
    await first.sync();
    first.stop();
    const second = create(makeId());
    await second.sync();
    native.refresh('new-native-token');
    await new Promise((resolve) => setTimeout(resolve, 0));
    second.stop();
    assert.equal(uuids, 1);
    assert.equal(requests.length, 3);
    for (const request of requests) {
      assert.equal(request.url, 'https://irest.lasanimedia.center/api/v1/devices/push-token');
      assert.equal(request.config.headers.Authorization, 'Bearer customer-token');
      assert.equal(request.body.device_id, 'uuid-1');
      assert.deepEqual(Object.keys(request.body).sort(), ['device_id', 'push_token']);
    }
    assert.equal(requests[2].body.push_token, 'ExpoPushToken[new-native-token]');
    assert.ok(debugEvents.some(({ event, data }) => event === 'device' && data.deviceId === 'uuid-1'));
    assert.ok(debugEvents.some(({ event, data }) => event === 'token' && data.pushToken === 'ExpoPushToken[new-native-token]'));
    assert.ok(debugEvents.some(({ event }) => event === 'registered'));
    assert.ok(debugEvents.some(({ event, data }) => event === 'registered' && data.status === 200));
    assert.ok(debugEvents.some(({ event }) => event === 'registering'));
    assert.ok(debugEvents.some(({ event }) => event === 'token-refresh'));
  } finally { axios.post = oldPost; }
});

test('denied permission does not create an ID, obtain a token or register', async () => {
  let calls = 0;
  const debugEvents = [];
  const native = notifications(false);
  native.getExpoPushTokenAsync = async () => { calls += 1; };
  const registration = createPushRegistration({ notifications: native, platform: 'ios', projectId: 'project',
    getDeviceId: async () => { calls += 1; }, register: async () => { calls += 1; },
    onDebug: (event, data) => debugEvents.push({ event, data }) });
  await registration.sync();
  registration.stop();
  assert.equal(calls, 0);
  assert.ok(debugEvents.some(({ event, data }) => event === 'permission-skipped' && data.status === 'denied'));
});

test('iOS can use only the system permission prompt and registers after it is granted', async () => {
  const steps = [];
  let granted = false;
  const native = notifications();
  native.getPermissionsAsync = async () => ({ granted, status: granted ? 'granted' : 'denied', canAskAgain: true });
  native.requestPermissionsAsync = async () => { steps.push('system prompt'); granted = true; return { granted: true, status: 'granted' }; };
  const registration = createPushRegistration({ notifications: native, platform: 'ios', projectId: 'project',
    askPermission: async () => true,
    getDeviceId: async () => 'id', register: async () => { steps.push('backend'); } });
  await registration.sync();
  registration.stop();
  assert.deepEqual(steps, ['system prompt', 'backend']);
});

test('Android settings flow does not request a system dialog and registers after returning with permission', async () => {
  let granted = false;
  let resolveSettings;
  let registrations = 0;
  const native = notifications();
  native.getPermissionsAsync = async () => ({ granted, status: granted ? 'granted' : 'denied', canAskAgain: true });
  native.requestPermissionsAsync = async () => { throw new Error('Unexpected system dialog'); };
  const registration = createPushRegistration({ notifications: native, platform: 'android', projectId: 'project',
    askPermission: () => new Promise((resolve) => { resolveSettings = resolve; }),
    getDeviceId: async () => 'id', register: async () => { registrations += 1; } });
  const initial = registration.sync();
  while (!resolveSettings) await new Promise((resolve) => setTimeout(resolve, 0));
  granted = true;
  const resumed = registration.resume();
  resolveSettings(false);
  await Promise.all([initial, resumed]);
  registration.stop();
  assert.equal(registrations, 1);
});

test('notification settings opens the Android app-specific page with a fallback', async () => {
  const calls = [];
  const linking = {
    sendIntent: async (...args) => { calls.push(args); },
    openSettings: async () => { calls.push('fallback'); },
  };
  await openNotificationSettings({ platform: 'android', packageName: 'com.test.app', linking });
  assert.deepEqual(calls, [['android.settings.APP_NOTIFICATION_SETTINGS', [{ key: 'android.provider.extra.APP_PACKAGE', value: 'com.test.app' }]]]);
  linking.sendIntent = async () => { throw new Error('No settings activity'); };
  await openNotificationSettings({ platform: 'android', packageName: 'com.test.app', linking });
  assert.equal(calls.at(-1), 'fallback');
});

test('Not now persists across restart and prompts again after seven days', async () => {
  const data = new Map();
  const saved = { get: async (key) => data.get(key) ?? null, set: async (key, value) => { data.set(key, value); return true; }, remove: async (key) => { data.delete(key); return true; } };
  let time = 1700000000000;
  let prompts = 0;
  const makeReminder = () => createNotificationReminder({ storage: saved, key: 'reminder', now: () => time });
  const makeRegistration = (reminder) => createPushRegistration({ notifications: notifications(false), platform: 'android', projectId: 'project', reminder,
    askPermission: async () => { prompts += 1; await reminder.defer(); return false; },
    getDeviceId: async () => { throw new Error('Should not request a token'); }, register: async () => { throw new Error('Should not register'); } });
  const first = makeRegistration(makeReminder());
  await first.sync();
  first.stop();
  const second = makeRegistration(makeReminder());
  time += NOTIFICATION_REMINDER_MS - 1;
  await second.sync();
  assert.equal(prompts, 1);
  time += 1;
  await second.resume();
  assert.equal(prompts, 2);
  second.stop();
});

test('permission enabled during cooldown registers immediately and clears reminder', async () => {
  const data = new Map();
  const saved = { get: async (key) => data.get(key) ?? null, set: async (key, value) => { data.set(key, value); return true; }, remove: async (key) => { data.delete(key); return true; } };
  const reminder = createNotificationReminder({ storage: saved, key: 'reminder', now: () => 1000 });
  await reminder.defer();
  let granted = false;
  let prompts = 0;
  let registrations = 0;
  const native = notifications();
  native.getPermissionsAsync = async () => ({ granted, status: granted ? 'granted' : 'denied', canAskAgain: true });
  const registration = createPushRegistration({ notifications: native, platform: 'android', projectId: 'project', reminder,
    askPermission: async () => { prompts += 1; return false; }, getDeviceId: async () => 'id', register: async () => { registrations += 1; } });
  await registration.sync();
  granted = true;
  await registration.resume();
  registration.stop();
  assert.equal(prompts, 0);
  assert.equal(registrations, 1);
  assert.equal(data.has('reminder'), false);
});

test('reminder uses in-memory cooldown if saving the preference fails', async () => {
  const reminder = createNotificationReminder({ storage: { get: async () => null, set: async () => false, remove: async () => true }, key: 'reminder', now: () => 1000 });
  await reminder.defer();
  assert.equal(await reminder.isDue(), false);
});

test('permission already granted skips explanation and refusal does not repeatedly prompt', async () => {
  let prompts = 0;
  let calls = 0;
  const granted = createPushRegistration({ notifications: notifications(), platform: 'ios', projectId: 'project',
    askPermission: async () => { prompts += 1; return true; }, getDeviceId: async () => 'id', register: async () => { calls += 1; } });
  await granted.sync();
  granted.stop();
  assert.equal(prompts, 0);
  assert.equal(calls, 1);

  const denied = notifications(false);
  denied.requestPermissionsAsync = async () => { throw new Error('OS prompt should not be shown'); };
  const registration = createPushRegistration({ notifications: denied, platform: 'ios', projectId: 'project',
    askPermission: async () => { prompts += 1; return false; }, getDeviceId: async () => 'id', register: async () => { calls += 1; } });
  await Promise.all([registration.sync(), registration.sync()]);
  await registration.sync();
  registration.stop();
  assert.equal(prompts, 1);
  assert.equal(calls, 1);
});

test('disabled notifications are not registered even if the Android permission flag is granted', async () => {
  const native = notifications();
  native.getPermissionsAsync = async () => ({ granted: true, status: 'denied', canAskAgain: false });
  let registered = false;
  let canAskAgain;
  const registration = createPushRegistration({ notifications: native, platform: 'android', projectId: 'project',
    askPermission: async (permission) => { canAskAgain = permission.canAskAgain; return false; },
    getDeviceId: async () => 'id', register: async () => { registered = true; } });
  await registration.sync();
  registration.stop();
  assert.equal(canAskAgain, false);
  assert.equal(registered, false);
});

test('stopping a signed-out session prevents a pending registration', async () => {
  let release;
  let calls = 0;
  const native = notifications();
  native.getExpoPushTokenAsync = () => new Promise((resolve) => { release = resolve; });
  const registration = createPushRegistration({ notifications: native, platform: 'ios', projectId: 'project',
    getDeviceId: async () => 'id', register: async () => { calls += 1; } });
  const task = registration.sync();
  while (!release) await new Promise((resolve) => setTimeout(resolve, 0));
  registration.stop();
  release({ data: 'ExpoPushToken[value]' });
  await task;
  assert.equal(calls, 0);
});

test('logs the failed stage and preserves backend error status without leaking credentials', async () => {
  const errors = [];
  const registration = createPushRegistration({
    notifications: notifications(), platform: 'ios', projectId: 'project',
    getDeviceId: async () => 'id',
    register: async () => { throw { code: 'ERR_BAD_REQUEST', response: { status: 401 } }; },
    onError: (error, stage) => errors.push({ code: error.code, status: error.response?.status, stage }),
  });
  await registration.sync();
  registration.stop();
  assert.deepEqual(errors, [{ code: 'ERR_BAD_REQUEST', status: 401, stage: 'backend-registration' }]);
});

test('missing Expo token reports token generation failure and does not call backend', async () => {
  const native = notifications();
  native.getExpoPushTokenAsync = async () => ({});
  const errors = [];
  let sent = false;
  const registration = createPushRegistration({ notifications: native, platform: 'ios', projectId: 'project',
    getDeviceId: async () => 'id', register: async () => { sent = true; },
    onError: (error, stage) => errors.push({ code: error.code, stage }) });
  await registration.sync();
  registration.stop();
  assert.equal(sent, false);
  assert.deepEqual(errors, [{ code: 'EMPTY_EXPO_TOKEN', stage: 'expo-token' }]);
});
