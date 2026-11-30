/**
 * Platform differences for the shared TypeScript core.
 *
 * Android can implement incoming-message read-aloud with an explicit
 * Notification Listener permission and in-app consent (parent-gated).
 *
 * iOS does not allow third-party apps to read incoming SMS or iMessage.
 * The iOS path guides the user to Apple's built-in Announce Notifications
 * and Siri, with voice-guided setup steps inside the app.
 *
 * Neither platform lets a third-party app silently send SMS or email
 * without a system compose sheet. After the in-app spoken "yes", we hand
 * the confirmed draft to the OS composer (expo-mail-composer / expo-sms).
 * The OS may still show its own Send button.
 */

export type FeatureSupport = 'supported' | 'unsupported-use-system' | 'requires-dev-build';

export type PlatformFeatureMap = {
  os: 'ios' | 'android' | 'web' | 'unknown';
  incomingMessageReadAloud: FeatureSupport;
  incomingMessageGuidance: string;
  notificationListenerPermission: boolean;
  systemComposerAfterVoiceConfirm: boolean;
  onDeviceSpeechRecognition: FeatureSupport;
  spatialAudio: 'stereo-pan';
};

const ANDROID_GUIDANCE =
  'On Android, this app can read incoming phone messages aloud if you grant Notification access in system settings and a parent turns the feature on. The app will ask before enabling it.';

const IOS_GUIDANCE =
  "iOS does not allow this app to read incoming text messages or iMessage. To hear messages, use Apple's built-in Announce Notifications with Siri. Open Settings, then Accessibility, then Spoken Content, and turn on Announce Notifications. You can also say Hey Siri, announce notifications, or enable it under Siri settings. This app cannot bypass that system restriction.";

const WEB_GUIDANCE =
  'Incoming message read-aloud is not available on web. Use the iOS or Android app.';

export function getPlatformFeatures(os: string = 'unknown'): PlatformFeatureMap {
  if (os === 'android') {
    return {
      os: 'android',
      incomingMessageReadAloud: 'requires-dev-build',
      incomingMessageGuidance: ANDROID_GUIDANCE,
      notificationListenerPermission: true,
      systemComposerAfterVoiceConfirm: true,
      onDeviceSpeechRecognition: 'requires-dev-build',
      spatialAudio: 'stereo-pan',
    };
  }
  if (os === 'ios') {
    return {
      os: 'ios',
      incomingMessageReadAloud: 'unsupported-use-system',
      incomingMessageGuidance: IOS_GUIDANCE,
      notificationListenerPermission: false,
      systemComposerAfterVoiceConfirm: true,
      onDeviceSpeechRecognition: 'requires-dev-build',
      spatialAudio: 'stereo-pan',
    };
  }
  return {
    os: os === 'web' ? 'web' : 'unknown',
    incomingMessageReadAloud: 'unsupported-use-system',
    incomingMessageGuidance: WEB_GUIDANCE,
    notificationListenerPermission: false,
    systemComposerAfterVoiceConfirm: false,
    onDeviceSpeechRecognition: 'unsupported-use-system',
    spatialAudio: 'stereo-pan',
  };
}

export const PlatformFeatures = getPlatformFeatures('unknown');

