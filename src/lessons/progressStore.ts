import AsyncStorage from '@react-native-async-storage/async-storage';

import { defaultProgress, type ProgressState } from './progress';

const KEY = 'haptic-letters/progress-v1';

export async function loadProgress(): Promise<ProgressState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) {
      return defaultProgress();
    }
    const parsed = JSON.parse(raw) as ProgressState;
    return { ...defaultProgress(), ...parsed, tracks: { ...defaultProgress().tracks, ...parsed.tracks } };
  } catch {
    return defaultProgress();
  }
}

export async function saveProgress(state: ProgressState): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}

const VISION_KEY = 'haptic-letters/vision-api-key';

export async function loadVisionApiKey(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(VISION_KEY);
  } catch {
    return null;
  }
}

export async function saveVisionApiKey(key: string | null): Promise<void> {
  if (!key) {
    await AsyncStorage.removeItem(VISION_KEY);
    return;
  }
  await AsyncStorage.setItem(VISION_KEY, key);
}
