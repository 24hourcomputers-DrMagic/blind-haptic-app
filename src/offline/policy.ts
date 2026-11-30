/**
 * Offline-first policy.
 *
 * Lessons, earcons, haptics, Braille maps, and progress are bundled or
 * stored on device. The app does not need a network connection for the
 * keyboard, lessons, reading mode, tutorial, or parent dashboard.
 *
 * Speech-to-text: on-device recognition is preferred
 * (`requiresOnDeviceRecognition: true`). That needs a development build
 * and a downloaded language pack on the device. Cloud STT is off by
 * default and is only used if a parent enables it; it requires a network.
 *
 * Text-to-speech uses the OS voice engine (expo-speech), which is
 * typically on-device once a voice is installed.
 *
 * Photo description and outgoing send may need a network only when the
 * user opts into an online vision endpoint or when the OS mail/SMS sheet
 * needs one. Those paths are optional and announced.
 */

export type OfflineCapability = {
  id: string;
  worksOffline: boolean;
  notes: string;
};

export const OFFLINE_CAPABILITIES: OfflineCapability[] = [
  { id: 'lessons', worksOffline: true, notes: 'Letters, numbers, and phrases are bundled.' },
  { id: 'haptics', worksOffline: true, notes: 'Patterns are generated on device.' },
  { id: 'earcons', worksOffline: true, notes: 'Stereo WAV cues are bundled in the app.' },
  { id: 'tts', worksOffline: true, notes: 'Uses the operating system voice once it is installed.' },
  { id: 'stt-on-device', worksOffline: true, notes: 'Needs a dev build and a downloaded language pack.' },
  { id: 'stt-cloud', worksOffline: false, notes: 'Parent-gated fallback only; off by default.' },
  { id: 'progress', worksOffline: true, notes: 'Saved in local storage. No cloud account.' },
  { id: 'photo-offline', worksOffline: true, notes: 'User can dictate a description by voice.' },
  { id: 'photo-online', worksOffline: false, notes: 'Optional vision API; photo leaves the device only after a warning and yes.' },
  { id: 'compose', worksOffline: true, notes: 'Drafts are local. The OS composer may need a network to deliver.' },
];

export function usesNetwork(options: {
  allowCloudStt: boolean;
  onlineVision: boolean;
}): boolean {
  return options.allowCloudStt || options.onlineVision;
}
