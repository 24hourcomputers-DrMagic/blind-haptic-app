import { describe, expect, it } from 'vitest';

import { motionDuration } from './duration';

describe('reduced motion', () => {
  it('drops the sliding panel duration to zero when reduce motion is on', () => {
    expect(motionDuration(true, 240)).toBe(0);
    expect(motionDuration(false, 240)).toBe(240);
    expect(motionDuration(false, 0)).toBe(0);
  });
});
