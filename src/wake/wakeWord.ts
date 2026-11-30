/**
 * Wake-word service interface.
 *
 * A real on-device engine (Picovoice Porcupine, openWakeWord, or Vosk
 * keyword mode) is not bundled. Those engines need their own license or
 * access key, which must never be committed. This module stores opt-in
 * settings and describes platform limits honestly.
 */

export type WakeWordSettings = {
  enabled: boolean;
  /** User-chosen phrase, set by voice. */
  phrase: string;
  /** 0 (least sensitive) to 1 (most). */
  sensitivity: number;
  micConsent: boolean;
};

export const defaultWakeWordSettings = (): WakeWordSettings => ({
  enabled: false,
  phrase: 'hey letters',
  sensitivity: 0.5,
  micConsent: false,
});

export type WakeWordEngine = {
  id: string;
  isAvailable: () => Promise<boolean>;
  start: (settings: WakeWordSettings, onTrigger: () => void) => Promise<void>;
  stop: () => Promise<void>;
};

export function createUnavailableWakeEngine(): WakeWordEngine {
  return {
    id: 'unavailable-stub',
    isAvailable: async () => false,
    start: async () => {
      throw new Error(
        'No on-device wake-word engine is bundled. A development build with Porcupine, openWakeWord, or Vosk, and a license key stored only on the device, would be required.',
      );
    },
    stop: async () => undefined,
  };
}

export function clampSensitivity(value: number): number {
  return Math.max(0, Math.min(1, Math.round(value * 10) / 10));
}

export const WAKE_WORD_LIMITS = {
  android:
    'Always-listening wake word on Android needs a foreground service and a persistent notification. Without that (this version), the wake word can only run while the app is open.',
  ios: "iOS restricts background microphone use. Hands-free wake works only while this app is open and in the foreground. To open the app when it is closed, use Siri Shortcuts or say Hey Siri, open Haptic Letters.",
  privacy:
    'Wake-word audio should be processed on-device and must not be recorded or uploaded. A licensed engine key, if you add one, belongs in secure device storage, never in git.',
  battery: 'Always-listening uses extra battery. Keep the feature off unless you need it.',
};

export function confirmWakePhrase(phrase: string): string {
  const cleaned = phrase.trim().toLowerCase();
  return `Your wake word is set to ${cleaned}. I will only listen after you turn this on and allow the microphone. When it triggers, I will say: I'm listening.`;
}
