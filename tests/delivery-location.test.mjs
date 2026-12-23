import assert from 'node:assert/strict';
import test from 'node:test';
import { getDeliveryLocation, loadDeliveryLocation } from '../src/features/orders/delivery-location.js';

test('missing native location reports an actionable error when requested', () => {
  assert.throws(() => loadDeliveryLocation(() => { throw new Error("Cannot find native module 'ExpoLocation'"); }), {
    code: 'LOCATION_UNAVAILABLE',
  });
  const location = mockLocation();
  assert.equal(loadDeliveryLocation(() => location), location);
});

function mockLocation(overrides = {}) {
  return {
    Accuracy: { High: 4 },
    requestForegroundPermissionsAsync: async () => ({ granted: true }),
    hasServicesEnabledAsync: async () => true,
    getCurrentPositionAsync: async () => ({ coords: { latitude: 0, longitude: -2.2426, accuracy: 15 } }),
    ...overrides,
  };
}

test('retrieves fresh coordinates with zero and negative values intact', async () => {
  let options;
  const location = mockLocation({ getCurrentPositionAsync: async (value) => {
    options = value;
    return { coords: { latitude: 0, longitude: -2.2426, accuracy: 15 } };
  } });
  assert.deepEqual(await getDeliveryLocation(location), { latitude: 0, longitude: -2.2426, accuracy: 15 });
  assert.deepEqual(options, { accuracy: 4 });
});

test('reports denied or blocked permission without requesting coordinates', async () => {
  let called = false;
  for (const canAskAgain of [true, false]) {
    const location = mockLocation({
      requestForegroundPermissionsAsync: async () => ({ granted: false, canAskAgain }),
      getCurrentPositionAsync: async () => { called = true; },
    });
    await assert.rejects(getDeliveryLocation(location), { code: canAskAgain ? 'PERMISSION_DENIED' : 'PERMISSION_BLOCKED' });
  }
  assert.equal(called, false);
});

test('reports disabled location services, timeout and invalid coordinates', async () => {
  await assert.rejects(getDeliveryLocation(mockLocation({ hasServicesEnabledAsync: async () => false })), { code: 'SERVICES_DISABLED' });
  await assert.rejects(getDeliveryLocation(mockLocation({ getCurrentPositionAsync: () => new Promise(() => {}) }), 5), /time/);
  await assert.rejects(getDeliveryLocation(mockLocation({ getCurrentPositionAsync: async () => ({ coords: { latitude: 91, longitude: 1 } }) })), /valid location/);
});
