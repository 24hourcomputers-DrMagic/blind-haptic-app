import { describe, expect, it } from 'vitest';

import { LETTERS } from '../types';
import {
  answerNo,
  answerYes,
  helpSpeech,
  openTrack,
  repeat,
  startLesson,
  trackItems,
} from './lesson';

const alwaysQuiz = () => 0.1;
const neverQuiz = () => 0.9;
const yesQuiz = (() => {
  let i = 0;
  const values = [0.1, 0.1]; // nextItem rng < 0.3 → quiz; makeQuiz isYes < 0.5 → yes
  return () => {
    const v = values[i] ?? 0.1;
    i += 1;
    return v;
  };
})();

describe('six-quadrant lesson state', () => {
  it('covers every letter, digit, and bundled phrase', () => {
    expect(trackItems('letters').map((item) => item.print).join('')).toBe([...LETTERS].join(''));
    expect(trackItems('numbers')).toHaveLength(10);
    expect(trackItems('phrases').length).toBeGreaterThanOrEqual(9);
  });

  it('opens a track on first activate and advances on the next activate', () => {
    let state = openTrack(startLesson(), 'letters', neverQuiz);
    expect(state.item?.print).toBe('A');
    expect(state.lastSpoken.toLowerCase()).toContain('letter a');
    state = openTrack(state, 'letters', neverQuiz);
    expect(state.item?.print).toBe('B');
  });

  it('repeats the current item and help mentions it', () => {
    const state = openTrack(startLesson(), 'numbers', neverQuiz);
    expect(repeat(state).lastSpoken.toLowerCase()).toContain('number 0');
    expect(helpSpeech(state, 'Layout.').toLowerCase()).toContain('number 0');
  });

  it('grades a yes/no quiz and then continues', () => {
    let state = openTrack(startLesson(), 'letters', neverQuiz);
    // Force a quiz with isYes true: played A, prompt A
    state = {
      ...state,
      quiz: {
        played: state.item!,
        prompt: state.item!,
        isYes: true,
        spokenPrompt: 'Is this the letter A?',
      },
    };
    const yes = answerYes(state, neverQuiz);
    expect(yes.quiz).toBeNull();
    expect(yes.lastSpoken.toLowerCase()).toContain('yes');
    const noOnYesQuestion = answerNo(state, neverQuiz);
    expect(noOnYesQuestion.lastSpoken.toLowerCase()).toMatch(/letter a/);
  });
});
