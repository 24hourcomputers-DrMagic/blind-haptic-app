import { describe, expect, it } from 'vitest';

import { LETTERS } from '../types';
import {
  LETTER_PATTERNS,
  MORSE,
  QUADRANT_PATTERNS,
  encodeWord,
  patternKey,
  toAndroidVibrationPattern,
} from './mapping';
import { DIGIT_MORSE, DIGIT_PATTERNS } from './numbers';
import { DIGITS } from '../types';

describe('letter Morse mapping', () => {
  it('covers every letter with a unique Morse string', () => {
    const codes = LETTERS.map((letter) => MORSE[letter]);
    expect(codes).toHaveLength(26);
    expect(new Set(codes).size).toBe(26);
  });

  it('produces a unique haptic pulse key for every letter', () => {
    const keys = LETTERS.map((letter) => patternKey(LETTER_PATTERNS[letter].pulses));
    expect(new Set(keys).size).toBe(26);
  });

  it('exports Android patterns that start with a zero delay', () => {
    const pattern = toAndroidVibrationPattern(LETTER_PATTERNS.S.pulses);
    expect(pattern[0]).toBe(0);
    expect(pattern.length).toBeGreaterThan(2);
  });
});

describe('quadrant patterns', () => {
  it('has eight distinct patterns', () => {
    const keys = ([1, 2, 3, 4, 5, 6, 7, 8] as const).map((index) =>
      patternKey(QUADRANT_PATTERNS[index].pulses),
    );
    expect(new Set(keys).size).toBe(8);
  });
});

describe('digit Morse', () => {
  it('covers 0-9 uniquely', () => {
    const codes = DIGITS.map((digit) => DIGIT_MORSE[digit]);
    expect(new Set(codes).size).toBe(10);
    expect(DIGIT_PATTERNS['0'].pulses.length).toBeGreaterThan(0);
  });
});

describe('word signatures', () => {
  it('encodes a word with a start marker, first letter, length, and last letter', () => {
    const cat = encodeWord('cat');
    const bat = encodeWord('bat');
    expect(cat.pulses.length).toBeGreaterThan(3);
    expect(patternKey(cat.pulses)).not.toBe(patternKey(bat.pulses));
  });
});
