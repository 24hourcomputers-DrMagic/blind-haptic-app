import * as Speech from 'expo-speech';

import type { VoiceSettings } from './voices';

const defaultSettings: VoiceSettings = {
  enabled: true,
  rate: 0.9,
  voiceIdentifier: null,
};

let settings: VoiceSettings = { ...defaultSettings };

export function setSpeechSettings(next: Partial<VoiceSettings>): VoiceSettings {
  settings = { ...settings, ...next };
  return settings;
}

export function getSpeechSettings(): VoiceSettings {
  return settings;
}

export function stopSpeaking(): void {
  Speech.stop();
}

export async function speak(
  text: string,
  options?: { interrupt?: boolean; rate?: number },
): Promise<void> {
  if (!settings.enabled || !text.trim()) {
    return;
  }
  if (options?.interrupt !== false) {
    Speech.stop();
  }
  const rate = options?.rate ?? settings.rate;
  return new Promise((resolve) => {
    Speech.speak(text, {
      language: 'en-US',
      rate,
      voice: settings.voiceIdentifier ?? undefined,
      onDone: () => resolve(),
      onStopped: () => resolve(),
      onError: () => resolve(),
    });
  });
}

export async function listVoices(): Promise<Speech.Voice[]> {
  try {
    return await Speech.getAvailableVoicesAsync();
  } catch {
    return [];
  }
}
