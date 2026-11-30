import { Audio } from 'expo-av';

import { CUE_ASSETS } from './cueAssets';
import type { CueId } from './cueMap';

let current: Audio.Sound | null = null;
let audioReady = false;

export async function ensureAudioMode(): Promise<void> {
  if (audioReady) {
    return;
  }
  await Audio.setAudioModeAsync({
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
    shouldDuckAndroid: true,
    playThroughEarpieceAndroid: false,
  });
  audioReady = true;
}

export async function playCue(id: CueId): Promise<void> {
  try {
    await ensureAudioMode();
    if (current) {
      try {
        await current.unloadAsync();
      } catch {
        // already unloaded
      }
      current = null;
    }
    const { sound } = await Audio.Sound.createAsync(CUE_ASSETS[id], {
      shouldPlay: true,
      volume: 1,
      isLooping: false,
    });
    current = sound;
    sound.setOnPlaybackStatusUpdate((status) => {
      if (!status.isLoaded) {
        return;
      }
      if (status.didJustFinish) {
        sound.unloadAsync().catch(() => undefined);
        if (current === sound) {
          current = null;
        }
      }
    });
  } catch {
    // Audio may be unavailable in tests or on a simulator without sound.
  }
}

export async function stopCue(): Promise<void> {
  if (!current) {
    return;
  }
  try {
    await current.stopAsync();
    await current.unloadAsync();
  } catch {
    // ignore
  }
  current = null;
}
