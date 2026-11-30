/**
 * Spatial audio for the eight-quadrant keyboard.
 *
 * Approach: each quadrant earcon is a bundled stereo WAV with equal-power
 * pan and a modest elevation cue (top row brighter/louder, bottom row
 * darker/quieter). Playback is through expo-av, fully offline, no network
 * and no extra native spatializer.
 *
 * This is stereo imaging, not true 3D / HRTF. Limits:
 * - Left/right position is clear on headphones and most earbuds.
 * - Speaker playback (phone speaker, a room speaker) has a much weaker
 *   stereo image; the distinct pitch/rhythm of each quadrant still helps.
 * - "Up" vs "down" cannot be placed in a stereo pair the way left/right
 *   can. We approximate elevation with brightness and level only.
 * - expo-av does not expose a portable 3D panner (no HRTF) that works the
 *   same on iOS, Android, and web, so we bake pan into the assets instead
 *   of relying on a runtime pan API that is missing or inconsistent.
 * - True binaural 3D would need a platform spatial API (iOS
 *   AVAudioEngine / PHASE, Android Spatializer) and a development build
 *   with a custom native module. That is not implemented here.
 */

import type { QuadrantIndex } from '../types';

export type Elevation = 'top' | 'bottom';

export type QuadrantSpatial = {
  quadrant: QuadrantIndex;
  /** Equal-power pan in the range -1 (left) to 1 (right). */
  pan: number;
  elevation: Elevation;
  label: string;
};

export const QUADRANT_SPATIAL: Record<QuadrantIndex, QuadrantSpatial> = {
  1: { quadrant: 1, pan: -1, elevation: 'top', label: 'top left' },
  2: { quadrant: 2, pan: -0.33, elevation: 'top', label: 'top, second from the left' },
  3: { quadrant: 3, pan: 0.33, elevation: 'top', label: 'top, second from the right' },
  4: { quadrant: 4, pan: 1, elevation: 'top', label: 'top right' },
  5: { quadrant: 5, pan: -1, elevation: 'bottom', label: 'bottom left' },
  6: { quadrant: 6, pan: -0.33, elevation: 'bottom', label: 'bottom, second from the left' },
  7: { quadrant: 7, pan: 0.33, elevation: 'bottom', label: 'bottom, second from the right' },
  8: { quadrant: 8, pan: 1, elevation: 'bottom', label: 'bottom right' },
};

export function equalPowerGains(pan: number): { left: number; right: number } {
  const clamped = Math.max(-1, Math.min(1, pan));
  const angle = (clamped + 1) * (Math.PI / 4);
  return { left: Math.cos(angle), right: Math.sin(angle) };
}
