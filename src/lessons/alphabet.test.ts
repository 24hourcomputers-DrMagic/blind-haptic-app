import { describe, expect, it } from 'vitest';

import { LETTERS } from '../types';
import {
  LETTER_GROUPS,
  allGroupedLetters,
  answerNo,
  answerYes,
  assertCurriculumComplete,
  createQuestion,
  nextQuestion,
  skipQuestion,
  startSession,
} from './alphabet';
import { allDigitsCovered } from './numbers';
import { PHRASE_GROUPS } from './phrases';

function rngFrom(values: number[]): () => number {
  let i = 0;
  return () => {
    const value = values[i % values.length] ?? 0;
    i += 1;
    return value;
  };
}

describe('alphabet curriculum', () => {
  it('places every letter in exactly one of eight groups', () => {
    expect(LETTER_GROUPS).toHaveLength(8);
    const letters = allGroupedLetters();
    expect(letters).toHaveLength(26);
    expect(new Set(letters).size).toBe(26);
    expect(assertCurriculumComplete()).toEqual({ ok: true });
    expect(letters.sort().join('')).toBe([...LETTERS].join(''));
  });
});

describe('yes/no lesson flow', () => {
  it('grades a correct yes and advances with next', () => {
    const session = startSession('abc', rngFrom([0, 0.1, 0.1]));
    expect(session.current).not.toBeNull();
    const question = session.current!;
    const result = question.isYes ? answerYes(session) : answerNo(session);
    expect(result.correct).toBe(true);
    expect(result.session.correct).toBe(1);
    const next = nextQuestion(result.session, rngFrom([0.9, 0.9, 0.9]));
    expect(next.current?.id).not.toBe(question.id);
  });

  it('records a skip and tells the player the missed letter', () => {
    const session = startSession('abc', rngFrom([0, 0, 0]));
    const skipped = skipQuestion(session, rngFrom([0.2, 0.8, 0.3]));
    expect(skipped.session.skipped).toBe(1);
    expect(skipped.spoken.toLowerCase()).toContain('skipped');
  });

  it('creates questions whose yes flag matches the letters', () => {
    const group = LETTER_GROUPS[0];
    const question = createQuestion(group, rngFrom([0.1, 0.8]));
    expect(question.isYes).toBe(question.playedLetter === question.promptLetter);
  });
});

describe('numbers and phrases', () => {
  it('covers digits 0-9', () => {
    expect(allDigitsCovered()).toBe(true);
  });

  it('bundles greeting, courtesy, and needs phrases', () => {
    expect(PHRASE_GROUPS).toHaveLength(3);
    expect(PHRASE_GROUPS.flatMap((group) => group.phrases).length).toBeGreaterThanOrEqual(9);
  });
});
