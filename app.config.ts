import type { ExpoConfig, ConfigContext } from 'expo/config';

/**
 * Shared Expo config for both production builds.
 * Bundle IDs are placeholders — replace before store submission.
 * See docs/RELEASE.md.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Haptic Letters',
  slug: 'blind-haptic-app',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  scheme: 'hapticletters',
  experiments: {
    baseUrl: '/blind-haptic-app',
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.drmagic.blindhapticapp',
    buildNumber: '1',
    infoPlist: {
      NSMicrophoneUsageDescription:
        'Haptic Letters uses the microphone so you can answer lessons and compose messages by talking.',
      NSSpeechRecognitionUsageDescription:
        'Haptic Letters transcribes your speech so you can answer and give commands by talking.',
      NSCameraUsageDescription:
        'Haptic Letters uses the camera so you can take a photo, hear a description, and attach it to a message.',
      NSPhotoLibraryUsageDescription:
        'Haptic Letters reads a photo you pick so it can describe it and attach it to a message.',
      NSContactsUsageDescription:
        'Haptic Letters looks up a contact when you say a name, so you can send a message by voice.',
      ITSAppUsesNonExemptEncryption: false,
    },
    privacyManifests: {
      NSPrivacyAccessedAPITypes: [],
    },
  },
  android: {
    package: 'com.drmagic.blindhapticapp',
    versionCode: 1,
    adaptiveIcon: {
      backgroundColor: '#0a0a0b',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    permissions: [
      'RECORD_AUDIO',
      'VIBRATE',
      'CAMERA',
      'READ_CONTACTS',
      'READ_MEDIA_IMAGES',
    ],
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-asset',
    'expo-mail-composer',
    [
      'expo-speech-recognition',
      {
        microphonePermission:
          'Allow Haptic Letters to use the microphone so you can answer and give commands by talking.',
        speechRecognitionPermission:
          'Allow Haptic Letters to transcribe your speech so you can answer by talking.',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'Allow Haptic Letters to use photos you pick so it can describe them and attach them to a message.',
        cameraPermission:
          'Allow Haptic Letters to use the camera so you can take a photo, hear a description, and attach it to a message.',
      },
    ],
    [
      'expo-contacts',
      {
        contactsPermission:
          'Allow Haptic Letters to look up a contact when you say a name.',
      },
    ],
    './modules/notification-reader/plugin/withNotificationReader.js',
  ],
  extra: {
    eas: {
      // Fill in after `eas init`. Do not put secrets here.
      projectId: process.env.EAS_PROJECT_ID ?? '',
    },
  },
});
