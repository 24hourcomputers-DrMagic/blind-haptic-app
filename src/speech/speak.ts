import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

import type { VoiceSettings } from './voices';
import {
  speakOnWeb,
  unlockWebSpeech,
  type WebSpeechSynth,
  type WebUtteranceInit,
} from './webSpeech';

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

function getWebSynth(): WebSpeechSynth | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.speechSynthesis) {
    return null;
  }
  return window.speechSynthesis as unknown as WebSpeechSynth;
}

function createBrowserUtterance(init: WebUtteranceInit): SpeechSynthesisUtterance {
  const utterance = new SpeechSynthesisUtterance(init.text);
  utterance.lang = init.lang;
  utterance.rate = init.rate;
  if (init.voice) {
    utterance.voice = init.voice as SpeechSynthesisVoice;
  }
  if (init.volume != null) {
    utterance.volume = init.volume;
  }
  if (init.onend) {
    utterance.onend = () => init.onend?.();
  }
  if (init.onerror) {
    utterance.onerror = () => init.onerror?.();
  }
  return utterance;
}

export function stopSpeaking(): void {
  const synth = getWebSynth();
  if (synth) {
    try {
      synth.cancel();
    } catch {
      // ignore
    }
    return;
  }
  Speech.stop();
}

/** Call from a pointer/touch down so Android Chrome allows later speak() in this gesture. */
export function unlockSpeechForGesture(): void {
  const synth = getWebSynth();
  if (synth) unlockWebSpeech(synth);
}

export async function speak(
  text: string,
  options?: { interrupt?: boolean; rate?: number },
): Promise<void> {
  if (!settings.enabled || !text.trim()) {
    return;
  }
  const rate = options?.rate ?? settings.rate;
  const synth = getWebSynth();
  if (synth) {
    return speakOnWeb(synth, createBrowserUtterance, text, {
      interrupt: options?.interrupt,
      rate,
    });
  }
  if (options?.interrupt !== false) {
    Speech.stop();
  }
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
