/**
 * English Grade 1 (uncontracted) Braille mapping for letters, numbers,
 * and a small set of punctuation.
 *
 * Refreshable Braille displays are not driven directly by this app.
 * VoiceOver (iOS) and TalkBack (Android) send accessibility text to a
 * connected display. Correct accessibilityLabel and role on every control
 * is what makes that work. Direct display drivers, BRF files, and Grade 2
 * contractions are out of scope.
 */

export const CAPITAL_INDICATOR = '⠠';
export const NUMBER_INDICATOR = '⠼';

export const GRADE1_LETTER: Record<string, string> = {
  a: '⠁', b: '⠃', c: '⠉', d: '⠙', e: '⠑', f: '⠋', g: '⠛', h: '⠓',
  i: '⠊', j: '⠚', k: '⠅', l: '⠇', m: '⠍', n: '⠝', o: '⠕', p: '⠏',
  q: '⠟', r: '⠗', s: '⠎', t: '⠞', u: '⠥', v: '⠧', w: '⠺', x: '⠭',
  y: '⠽', z: '⠵',
};

/** Digits 1-9-0 use the same cells as a-j, prefixed by the number indicator. */
export const GRADE1_DIGIT_CELL: Record<string, string> = {
  '1': '⠁', '2': '⠃', '3': '⠉', '4': '⠙', '5': '⠑',
  '6': '⠋', '7': '⠛', '8': '⠓', '9': '⠊', '0': '⠚',
};

export const GRADE1_PUNCTUATION: Record<string, string> = {
  ' ': '⠀', '.': '⠲', ',': '⠂', '?': '⠦', '!': '⠖',
  ';': '⠆', ':': '⠒', '-': '⠤', "'": '⠄', '’': '⠄', '"': '⠶',
};

const DOT_BITS = [1, 2, 4, 8, 16, 32, 64, 128];

export function cellToDots(cell: string): number[] {
  const code = cell.codePointAt(0);
  if (code === undefined || code < 0x2800 || code > 0x28ff) {
    return [];
  }
  const bits = code - 0x2800;
  const dots: number[] = [];
  DOT_BITS.forEach((bit, index) => {
    if (bits & bit) {
      dots.push(index + 1);
    }
  });
  return dots;
}

export function dotsToCell(dots: number[]): string {
  let bits = 0;
  for (const dot of dots) {
    if (dot >= 1 && dot <= 8) {
      bits |= DOT_BITS[dot - 1];
    }
  }
  return String.fromCodePoint(0x2800 + bits);
}

export type BrailleResult = {
  print: string;
  braille: string;
  cells: string[];
  dots: number[][];
};

export function toGrade1Braille(input: string): BrailleResult {
  const cells: string[] = [];
  let inNumber = false;

  for (const char of input) {
    if (/[0-9]/.test(char)) {
      if (!inNumber) {
        cells.push(NUMBER_INDICATOR);
        inNumber = true;
      }
      cells.push(GRADE1_DIGIT_CELL[char]);
      continue;
    }
    inNumber = false;
    if (/[A-Z]/.test(char)) {
      cells.push(CAPITAL_INDICATOR);
      cells.push(GRADE1_LETTER[char.toLowerCase()]);
      continue;
    }
    if (/[a-z]/.test(char)) {
      cells.push(GRADE1_LETTER[char]);
      continue;
    }
    if (char in GRADE1_PUNCTUATION) {
      cells.push(GRADE1_PUNCTUATION[char]);
      continue;
    }
  }

  return {
    print: input,
    braille: cells.join(''),
    cells,
    dots: cells.map(cellToDots),
  };
}

export function letterBraille(letter: string): BrailleResult {
  return toGrade1Braille(letter);
}

export function digitBraille(digit: string): BrailleResult {
  return toGrade1Braille(digit);
}

export function describeDots(dots: number[]): string {
  if (dots.length === 0) {
    return 'blank cell';
  }
  return `dots ${dots.join(' ')}`;
}
