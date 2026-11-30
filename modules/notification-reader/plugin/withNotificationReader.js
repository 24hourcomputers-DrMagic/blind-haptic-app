const { withAndroidManifest } = require('@expo/config-plugins');

function withNotificationReader(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    const application = manifest.application?.[0];
    if (!application) {
      return mod;
    }
    application.service = application.service ?? [];
    const already = application.service.some(
      (service) =>
        service.$?.['android:name'] ===
        'expo.modules.notificationreader.MessageNotificationListener',
    );
    if (!already) {
      application.service.push({
        $: {
          'android:name': 'expo.modules.notificationreader.MessageNotificationListener',
          'android:exported': 'true',
          'android:permission': 'android.permission.BIND_NOTIFICATION_LISTENER_SERVICE',
          'android:label': 'Haptic Letters message reader',
        },
        'intent-filter': [
          {
            action: [
              { $: { 'android:name': 'android.service.notification.NotificationListenerService' } },
            ],
          },
        ],
      });
    }
    return mod;
  });
}

module.exports = withNotificationReader;
