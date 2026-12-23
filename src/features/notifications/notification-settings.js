/** Open the app's notification settings, falling back to its general settings. */
export async function openNotificationSettings({ platform, packageName, linking }) {
  if (platform === 'android' && packageName) {
    try {
      await linking.sendIntent('android.settings.APP_NOTIFICATION_SETTINGS', [
        { key: 'android.provider.extra.APP_PACKAGE', value: packageName },
      ]);
      return;
    } catch {
      // Some Android devices do not expose the notification-specific screen.
    }
  }
  await linking.openSettings();
}
