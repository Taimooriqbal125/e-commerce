import { ensureOrderUpdatesChannel } from './notification-channel.js';

export function canRegisterPush(token, isSigningOut, platform) {
  return Boolean(token) && !isSigningOut && platform !== 'web';
}

function isPermissionGranted(permission) {
  return Boolean(permission?.granted) && permission.status !== 'denied';
}

export function createDeviceIdProvider({ storage, key, createUuid }) {
  let pending;
  return async () => {
    if (!pending) {
      pending = (async () => {
        if (!storage.isPersistent()) throw new Error('Device storage is unavailable.');
        const existing = await storage.get(key);
        if (existing) return existing;
        const id = createUuid();
        if (!(await storage.set(key, id))) throw new Error('Could not save the device ID.');
        return id;
      })().catch((error) => { pending = null; throw error; });
    }
    return pending;
  };
}

export function createPushRegistration({ notifications, platform, projectId, getDeviceId, register, onError, onDebug, askPermission, reminder }) {
  let active = true;
  let listener;
  let version = 0;
  let queue = Promise.resolve();
  let retryTimer;
  let permissionPrompted = false;
  let syncTask = null;

  function schedule(nativeToken) {
    const current = ++version;
    let stage = 'permission-check';
    clearTimeout(retryTimer);
    queue = queue.catch(() => {}).then(async () => {
      if (!active || current !== version) return;
      const permission = await notifications.getPermissionsAsync();
      if (!active || current !== version) return;
      if (!isPermissionGranted(permission)) {
        onDebug?.('permission-skipped', { status: permission.status ?? 'unknown' });
        return;
      }
      stage = 'device-id';
      const deviceId = await getDeviceId();
      if (!active || current !== version) return;
      onDebug?.('device', { deviceId });
      const options = { projectId, ...(nativeToken ? { devicePushToken: nativeToken } : {}) };
      stage = 'expo-token';
      onDebug?.('token-request', { refreshed: Boolean(nativeToken) });
      const pushToken = (await notifications.getExpoPushTokenAsync(options))?.data;
      if (!active || current !== version) return;
      if (!pushToken) {
        const error = new Error('Expo did not return a push token.');
        error.code = 'EMPTY_EXPO_TOKEN';
        throw error;
      }
      onDebug?.('token', { pushToken });
      stage = 'permission-recheck';
      const latestPermission = await notifications.getPermissionsAsync();
      if (!active || current !== version) return;
      if (!isPermissionGranted(latestPermission)) {
        onDebug?.('permission-skipped', { status: latestPermission.status ?? 'unknown' });
        return;
      }
      stage = 'backend-registration';
      onDebug?.('registering', { deviceId });
      const response = await register({ deviceId, pushToken });
      if (active && current === version) onDebug?.('registered', { deviceId, status: response?.status ?? null });
    }).catch((error) => {
      if (!active || current !== version) return;
      onError?.(error, stage);
      retryTimer = setTimeout(() => schedule(nativeToken), 30000);
    });
    return queue;
  }

  function sync() {
    if (!active) return Promise.resolve();
    if (syncTask) return syncTask;
    syncTask = (async () => {
      let stage = 'notification-channel';
      try {
        if (platform === 'android') {
          await ensureOrderUpdatesChannel(notifications);
        }
        stage = 'permission-check';
        let permission = await notifications.getPermissionsAsync();
        if (!active) return;
        onDebug?.('permission', { status: permission.status ?? 'unknown', granted: Boolean(permission.granted) });
        let reminderDue = true;
        if (!isPermissionGranted(permission) && reminder) {
          reminderDue = await reminder.isDue();
          if (!active) return;
          if (reminderDue) permissionPrompted = false;
          if (!reminderDue) onDebug?.('permission-cooldown', {});
        }
        if (!isPermissionGranted(permission) && !permissionPrompted && reminderDue) {
          permissionPrompted = true;
          stage = 'permission-explanation';
          const consent = await askPermission?.({ canAskAgain: permission.canAskAgain !== false });
          if (!active) return;
          if (consent && platform !== 'android' && permission.canAskAgain !== false) {
            onDebug?.('permission-request', {});
            stage = 'permission-request';
            permission = await notifications.requestPermissionsAsync();
            if (active) onDebug?.('permission', { status: permission.status ?? 'unknown', granted: Boolean(permission.granted) });
            if (active && !isPermissionGranted(permission)) await reminder?.defer();
          }
        }
        if (!active) return;
        if (!isPermissionGranted(permission)) {
          onDebug?.('permission-skipped', { status: permission.status ?? 'unknown' });
          return;
        }
        await reminder?.clear();
        if (!active) return;
        stage = 'token-listener';
        if (!listener) listener = notifications.addPushTokenListener((token) => {
          onDebug?.('token-refresh', {});
          schedule(token);
        });
        await schedule();
      } catch (error) {
        if (active) {
          onError?.(error, stage);
          clearTimeout(retryTimer);
          retryTimer = setTimeout(() => { sync(); }, 30000);
        }
      }
    })().finally(() => { syncTask = null; });
    return syncTask;
  }

  return {
    sync,
    resume() {
      return syncTask ? syncTask.then(() => active ? sync() : undefined) : sync();
    },
    stop() {
      active = false;
      version += 1;
      clearTimeout(retryTimer);
      listener?.remove();
    },
  };
}
