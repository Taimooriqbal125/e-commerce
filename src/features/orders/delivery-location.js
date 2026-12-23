/** Delay loading the native package so an older app build can still open checkout. */
export function loadDeliveryLocation(loadModule) {
  try {
    return loadModule();
  } catch (error) {
    if (error?.message?.includes("Cannot find native module 'ExpoLocation'")) {
      const unavailable = new Error('Location is unavailable in this app build. Please update the app, or continue without a location.');
      unavailable.code = 'LOCATION_UNAVAILABLE';
      throw unavailable;
    }
    throw error;
  }
}

/** Obtain one foreground location after the customer asks to share it. */
export async function getDeliveryLocation(location, timeoutMs = 20000) {
  const permission = await location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    const error = new Error(permission.canAskAgain === false
      ? 'Location permission is off. Enable it in your device settings, or continue without a location.'
      : 'Location permission was not granted. You can try again or continue without a location.');
    error.code = permission.canAskAgain === false ? 'PERMISSION_BLOCKED' : 'PERMISSION_DENIED';
    throw error;
  }
  if (!(await location.hasServicesEnabledAsync())) {
    const error = new Error('Turn on location services on your device, then try again.');
    error.code = 'SERVICES_DISABLED';
    throw error;
  }
  let timer;
  try {
    const position = await Promise.race([
      location.getCurrentPositionAsync({ accuracy: location.Accuracy.High }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Could not get your location in time. Please try again.')), timeoutMs);
      }),
    ]);
    const { latitude, longitude, accuracy } = position.coords;
    if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
      throw new Error('Could not get a valid location. Please try again.');
    }
    return { latitude, longitude, accuracy: Number.isFinite(accuracy) && accuracy >= 0 ? accuracy : null };
  } finally {
    clearTimeout(timer);
  }
}
