import type { Digit, QuadrantIndex } from '../types';
import { DIGITS } from '../types';
import type { Rng } from './alphabet';

export type NumberGroup = {
  id: string;
  quadrant: QuadrantIndex;
  digits: Digit[];
  textureLabel: string;
  positionLabel: string;
  spokenName: string;
};

/**
 * Numbers use the same eight-quadrant layout as letters so children can
 * keep the same spatial map. Two groups of five digits occupy quadrants
 * one and two; the other six quadrants are reserved for actions when
 * this track is open (see the numbers screen).
 */
export const NUMBER_GROUPS: NumberGroup[] = [
  {
    id: '0-4',
    quadrant: 1,
    digits: ['0', '1', '2', '3', '4'],
    textureLabel: 'smooth',
    positionLabel: 'top left, quadrant one',
    spokenName: 'numbers 0 through 4',
  },
  {
    id: '5-9',
    quadrant: 2,
    digits: ['5', '6', '7', '8', '9'],
    textureLabel: 'ridged',
    positionLabel: 'top, second from the left, quadrant two',
    spokenName: 'numbers 5 through 9',
  },
];

export type NumberQuestion = {
  id: string;
  groupId: string;
  playedDigit: Digit;
  promptDigit: Digit;
  isYes: boolean;
  spokenPrompt: string;
};

function pick<T>(items: T[], rng: Rng): T {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

export function getNumberGroup(groupId: string): NumberGroup | undefined {
  return NUMBER_GROUPS.find((group) => group.id === groupId);
}

export function createNumberQuestion(group: NumberGroup, rng: Rng): NumberQuestion {
  const playedDigit = pick(group.digits, rng);
  const isYes = rng() < 0.5;
  const promptDigit = isYes
    ? playedDigit
    : pick(group.digits.filter((digit) => digit !== playedDigit), rng);
  return {
    id: `${group.id}-${playedDigit}-${promptDigit}-${Math.floor(rng() * 1e9)}`,
    groupId: group.id,
    playedDigit,
    promptDigit,
    isYes,
    spokenPrompt: `Is this the number ${promptDigit}?`,
  };
}

export function allDigitsCovered(): boolean {
  const set = new Set(NUMBER_GROUPS.flatMap((group) => group.digits));
  return DIGITS.every((digit) => set.has(digit));
}
