import { describe, expect, it } from 'vitest';

import { LETTERS } from '../types';
import {
  CAPITAL_INDICATOR,
  GRADE1_LETTER,
  NUMBER_INDICATOR,
  cellToDots,
  digitBraille,
  dotsToCell,
  letterBraille,
  toGrade1Braille,
} from './grade1';

describe('Grade 1 Braille', () => {
  it('maps every letter to a unique cell', () => {
    const cells = LETTERS.map((letter) => GRADE1_LETTER[letter.toLowerCase()]);
    expect(new Set(cells).size).toBe(26);
  });

  it('adds a capital indicator before uppercase letters', () => {
    const result = letterBraille('A');
    expect(result.cells[0]).toBe(CAPITAL_INDICATOR);
    expect(result.cells[1]).toBe(GRADE1_LETTER.a);
  });

  it('prefixes a number indicator for digits', () => {
    const result = digitBraille('7');
    expect(result.cells[0]).toBe(NUMBER_INDICATOR);
    expect(result.braille.startsWith(NUMBER_INDICATOR)).toBe(true);
  });

  it('round-trips dots for a letter cell', () => {
    const dots = cellToDots(GRADE1_LETTER.a);
    expect(dots).toEqual([1]);
    expect(dotsToCell(dots)).toBe(GRADE1_LETTER.a);
  });

  it('converts a mixed phrase', () => {
    const result = toGrade1Braille('Hi 2');
    expect(result.cells[0]).toBe(CAPITAL_INDICATOR);
    expect(result.braille.includes(NUMBER_INDICATOR)).toBe(true);
  });
});
