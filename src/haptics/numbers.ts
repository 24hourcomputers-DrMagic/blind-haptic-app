import type { Digit } from '../types';
import type { HapticPattern, HapticPulse } from './mapping';
import { morseToPulses } from './mapping';

/** International Morse for digits 0-9. */
export const DIGIT_MORSE: Record<Digit, string> = {
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
  '0': '-----',
};

export const DIGIT_PATTERNS: Record<Digit, HapticPattern> = (
  Object.keys(DIGIT_MORSE) as Digit[]
).reduce((acc, digit) => {
  const code = DIGIT_MORSE[digit];
  acc[digit] = {
    id: `digit-${digit}`,
    label: `Number ${digit}`,
    description: `Morse ${code}`,
    pulses: morseToPulses(code),
  };
  return acc;
}, {} as Record<Digit, HapticPattern>);

export function encodeDigit(digit: Digit): HapticPulse[] {
  return DIGIT_PATTERNS[digit].pulses;
}
