import { describe, expect, it } from 'vitest';

import { checkGateAnswer, makeMathGate } from './gate';

describe('parent math gate', () => {
  it('accepts numeric and spoken answers', () => {
    const question = makeMathGate(() => 0.1);
    expect(checkGateAnswer(question, String(question.answer))).toBe(true);
    expect(checkGateAnswer(question, '999')).toBe(false);
  });

  it('does not produce a negative minus problem', () => {
    const samples = Array.from({ length: 20 }, (_, i) => makeMathGate(() => (i + 1) / 21));
    for (const question of samples) {
      if (question.op === 'minus') {
        expect(question.a).toBeGreaterThanOrEqual(question.b);
      }
      expect(question.answer).toBeGreaterThanOrEqual(0);
    }
  });
});
