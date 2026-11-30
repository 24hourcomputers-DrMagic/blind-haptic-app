import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';

import type { HapticPattern, HapticPulse, HapticStyle } from './mapping';

let reducedHaptics = false;

export function setReducedHaptics(value: boolean): void {
  reducedHaptics = value;
}

import { toAndroidVibrationPattern } from './mapping';

const IMPACT: Record<HapticStyle, Haptics.ImpactFeedbackStyle> = {
  light: Haptics.ImpactFeedbackStyle.Light,
  medium: Haptics.ImpactFeedbackStyle.Medium,
  heavy: Haptics.ImpactFeedbackStyle.Heavy,
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Play a mapped haptic pattern.
 * Android uses the millisecond vibration pattern.
 * iOS approximates each pulse with an impact style and a delay.
 */
export async function playHapticPattern(pattern: HapticPattern): Promise<void> {
  if (pattern.pulses.length === 0 || reducedHaptics) {
    return;
  }
  if (Platform.OS === 'android') {
    Vibration.vibrate(toAndroidVibrationPattern(pattern.pulses));
    return;
  }
  if (Platform.OS === 'ios') {
    await playIosApproximation(pattern.pulses);
    return;
  }
  // Web / unknown: best-effort impacts so development in a browser still ticks.
  await playIosApproximation(pattern.pulses);
}

async function playIosApproximation(pulses: HapticPulse[]): Promise<void> {
  for (const pulse of pulses) {
    try {
      await Haptics.impactAsync(IMPACT[pulse.style]);
    } catch {
      // Haptics are unavailable on some simulators and on web.
    }
    const wait = Math.max(pulse.durationMs, 40) + pulse.pauseMs;
    await sleep(wait);
  }
}

export function stopHaptics(): void {
  if (Platform.OS === 'android') {
    Vibration.cancel();
  }
}
