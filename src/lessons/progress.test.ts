import { describe, expect, it } from 'vitest';

import {
  accuracy,
  applyActivity,
  bumpRate,
  dashboardSummary,
  defaultProgress,
  recordAnswer,
} from './progress';

describe('progress and streaks', () => {
  it('starts a streak on first activity and increments on the next day', () => {
    const start = defaultProgress();
    const monday = applyActivity(start, new Date(2026, 10, 30));
    expect(monday.streakDays).toBe(1);
    const tuesday = applyActivity(monday, new Date(2026, 11, 1));
    expect(tuesday.streakDays).toBe(2);
    const thursday = applyActivity(tuesday, new Date(2026, 11, 3));
    expect(thursday.streakDays).toBe(1);
  });

  it('tracks accuracy per lesson track', () => {
    let state = defaultProgress();
    state = recordAnswer(state, 'letters', 'correct');
    state = recordAnswer(state, 'letters', 'incorrect');
    expect(accuracy(state.tracks.letters)).toBeCloseTo(0.5);
    expect(dashboardSummary(state)).toContain('letters');
  });

  it('clamps speech rate when speeding up or slowing down', () => {
    let state = defaultProgress();
    for (let i = 0; i < 20; i += 1) {
      state = bumpRate(state, 'faster');
    }
    expect(state.speechRate).toBeLessThanOrEqual(1.4);
    for (let i = 0; i < 40; i += 1) {
      state = bumpRate(state, 'slower');
    }
    expect(state.speechRate).toBeGreaterThanOrEqual(0.5);
  });
});
