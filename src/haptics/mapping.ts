/**
 * Central haptic mapping.
 *
 * Encoding choice: International Morse code for letters.
 *
 * Why Morse, not braille-dot-count:
 * - Every letter has a unique pulse/pause pattern.
 * - Braille cell dot-counts collide (for example D, F, and J are all
 *   three-dot letters in English braille), so they cannot identify a letter
 *   by themselves.
 * - Morse is a pulse/pause language that maps cleanly onto vibration
 *   motors on both iOS and Android.
 *
 * Platform fidelity:
 * - Android: `Vibration.vibrate(pattern)` honors the millisecond timings
 *   in this file, so the Morse rhythm can be felt accurately.
 * - iOS via expo-haptics: custom waveforms are not available in Expo Go
 *   or through the standard Impact API. We approximate a dot as a Light
 *   impact and a dash as a Heavy impact, with delays between them. The
 *   rhythm is recognizable but not as precise as Android.
 * - Words in large-text reading mode use a compact signature (first letter
 *   Morse, then length pulses, then last letter Morse) so a long word does
 *   not play a very long Morse string. Optional speech names the word.
 */

import type { Letter, QuadrantIndex } from '../types';

export type HapticStyle = 'light' | 'medium' | 'heavy';

export type HapticPulse = {
  /** Vibration length in ms. Honored on Android; mapped to impact style on iOS. */
  durationMs: number;
  style: HapticStyle;
  /** Silence after this pulse, in ms. */
  pauseMs: number;
};

export type HapticPattern = {
  id: string;
  label: string;
  description: string;
  pulses: HapticPulse[];
};

export const DOT_MS = 80;
export const DASH_MS = 240;
export const INTRA_MS = 80;
export const LETTER_GAP_MS = 200;

export const MORSE: Record<Letter, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
};

function symbolToPulse(symbol: string, isLast: boolean): HapticPulse {
  const pauseMs = isLast ? LETTER_GAP_MS : INTRA_MS;
  if (symbol === '.') {
    return { durationMs: DOT_MS, style: 'light', pauseMs };
  }
  return { durationMs: DASH_MS, style: 'heavy', pauseMs };
}

export function morseToPulses(code: string): HapticPulse[] {
  const chars = code.split('');
  return chars.map((symbol, i) => symbolToPulse(symbol, i === chars.length - 1));
}

export const LETTER_PATTERNS: Record<Letter, HapticPattern> = (
  Object.keys(MORSE) as Letter[]
).reduce((acc, letter) => {
  const code = MORSE[letter];
  acc[letter] = {
    id: `letter-${letter}`,
    label: `Letter ${letter}`,
    description: `Morse ${code} (${code.replace(/\./g, 'dot ').replace(/-/g, 'dash ').trim()})`,
    pulses: morseToPulses(code),
  };
  return acc;
}, {} as Record<Letter, HapticPattern>);

/**
 * Eight distinct quadrant patterns, independent of Morse so a letter group
 * does not feel like one of its letters.
 */
export const QUADRANT_PATTERNS: Record<QuadrantIndex, HapticPattern> = {
  1: {
    id: 'quadrant-1',
    label: 'Quadrant one',
    description: 'One short pulse',
    pulses: [{ durationMs: 90, style: 'light', pauseMs: 80 }],
  },
  2: {
    id: 'quadrant-2',
    label: 'Quadrant two',
    description: 'Two short pulses',
    pulses: [
      { durationMs: 90, style: 'light', pauseMs: 70 },
      { durationMs: 90, style: 'light', pauseMs: 80 },
    ],
  },
  3: {
    id: 'quadrant-3',
    label: 'Quadrant three',
    description: 'Three short pulses',
    pulses: [
      { durationMs: 70, style: 'light', pauseMs: 60 },
      { durationMs: 70, style: 'light', pauseMs: 60 },
      { durationMs: 70, style: 'light', pauseMs: 80 },
    ],
  },
  4: {
    id: 'quadrant-4',
    label: 'Quadrant four',
    description: 'One long pulse',
    pulses: [{ durationMs: 280, style: 'heavy', pauseMs: 80 }],
  },
  5: {
    id: 'quadrant-5',
    label: 'Quadrant five',
    description: 'Short then long',
    pulses: [
      { durationMs: 80, style: 'light', pauseMs: 70 },
      { durationMs: 260, style: 'heavy', pauseMs: 80 },
    ],
  },
  6: {
    id: 'quadrant-6',
    label: 'Quadrant six',
    description: 'Long then short',
    pulses: [
      { durationMs: 260, style: 'heavy', pauseMs: 70 },
      { durationMs: 80, style: 'light', pauseMs: 80 },
    ],
  },
  7: {
    id: 'quadrant-7',
    label: 'Quadrant seven',
    description: 'Two long pulses',
    pulses: [
      { durationMs: 240, style: 'heavy', pauseMs: 80 },
      { durationMs: 240, style: 'heavy', pauseMs: 80 },
    ],
  },
  8: {
    id: 'quadrant-8',
    label: 'Quadrant eight',
    description: 'Short, long, short',
    pulses: [
      { durationMs: 80, style: 'light', pauseMs: 60 },
      { durationMs: 240, style: 'heavy', pauseMs: 60 },
      { durationMs: 80, style: 'light', pauseMs: 80 },
    ],
  },
};

export type ActionHapticId =
  | 'confirm'
  | 'reject'
  | 'select'
  | 'correct'
  | 'incorrect'
  | 'word-marker';

export const ACTION_PATTERNS: Record<ActionHapticId, HapticPattern> = {
  confirm: {
    id: 'action-confirm',
    label: 'Confirm',
    description: 'Medium then heavy',
    pulses: [
      { durationMs: 70, style: 'medium', pauseMs: 40 },
      { durationMs: 140, style: 'heavy', pauseMs: 40 },
    ],
  },
  reject: {
    id: 'action-reject',
    label: 'Reject',
    description: 'Two heavy pulses',
    pulses: [
      { durationMs: 120, style: 'heavy', pauseMs: 80 },
      { durationMs: 120, style: 'heavy', pauseMs: 40 },
    ],
  },
  select: {
    id: 'action-select',
    label: 'Select',
    description: 'Single medium pulse',
    pulses: [{ durationMs: 70, style: 'medium', pauseMs: 40 }],
  },
  correct: {
    id: 'action-correct',
    label: 'Correct',
    description: 'Rising light-medium-heavy',
    pulses: [
      { durationMs: 60, style: 'light', pauseMs: 50 },
      { durationMs: 80, style: 'medium', pauseMs: 50 },
      { durationMs: 140, style: 'heavy', pauseMs: 40 },
    ],
  },
  incorrect: {
    id: 'action-incorrect',
    label: 'Incorrect',
    description: 'Heavy, pause, heavy',
    pulses: [
      { durationMs: 180, style: 'heavy', pauseMs: 140 },
      { durationMs: 180, style: 'heavy', pauseMs: 40 },
    ],
  },
  'word-marker': {
    id: 'word-marker',
    label: 'Word start',
    description: 'Short tick before a word signature',
    pulses: [{ durationMs: 40, style: 'light', pauseMs: 120 }],
  },
};

const MAX_WORD_LENGTH_PULSES = 8;

/**
 * Compact word signature used in large-text reading mode:
 * start marker, Morse of the first letter, one short pulse per character
 * (capped at 8), Morse of the last letter when the word has more than one
 * character.
 */
export function wordSignaturePulses(word: string): HapticPulse[] {
  const cleaned = word.replace(/[^A-Za-z]/g, '').toUpperCase();
  if (cleaned.length === 0) {
    return ACTION_PATTERNS['word-marker'].pulses;
  }
  const first = cleaned[0] as Letter;
  const last = cleaned[cleaned.length - 1] as Letter;
  const lengthPulses: HapticPulse[] = [];
  const ticks = Math.min(MAX_WORD_LENGTH_PULSES, cleaned.length);
  for (let i = 0; i < ticks; i += 1) {
    lengthPulses.push({
      durationMs: 40,
      style: 'light',
      pauseMs: i === ticks - 1 ? 160 : 50,
    });
  }
  const pulses: HapticPulse[] = [
    ...ACTION_PATTERNS['word-marker'].pulses,
    ...morseToPulses(MORSE[first]),
    ...lengthPulses,
  ];
  if (cleaned.length > 1) {
    pulses.push(...morseToPulses(MORSE[last]));
  }
  return pulses;
}

export function encodeWord(word: string): HapticPattern {
  const cleaned = word.replace(/[^A-Za-z]/g, '').toUpperCase() || word;
  return {
    id: `word-${cleaned.toLowerCase()}`,
    label: `Word ${cleaned}`,
    description:
      'Signature: start tick, first-letter Morse, length pulses, last-letter Morse',
    pulses: wordSignaturePulses(word),
  };
}

/** Android Vibration API pattern: [delay, vib, pause, vib, ...]. */
export function toAndroidVibrationPattern(pulses: HapticPulse[]): number[] {
  const pattern: number[] = [0];
  for (const pulse of pulses) {
    pattern.push(pulse.durationMs, pulse.pauseMs);
  }
  return pattern;
}

export function patternKey(pulses: HapticPulse[]): string {
  return pulses
    .map((p) => `${p.style}:${p.durationMs}:${p.pauseMs}`)
    .join('|');
}
