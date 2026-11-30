import { describe, expect, it } from 'vitest';

import { CUE_IDS } from './cueMap';
import { QUADRANT_SPATIAL, equalPowerGains } from './spatial';

describe('spatial pan table', () => {
  it('places the eight quadrants in two rows of distinct pans', () => {
    const top = [1, 2, 3, 4] as const;
    const bottom = [5, 6, 7, 8] as const;
    expect(top.map((i) => QUADRANT_SPATIAL[i].pan)).toEqual([-1, -0.33, 0.33, 1]);
    expect(bottom.map((i) => QUADRANT_SPATIAL[i].pan)).toEqual([-1, -0.33, 0.33, 1]);
    expect(top.every((i) => QUADRANT_SPATIAL[i].elevation === 'top')).toBe(true);
    expect(bottom.every((i) => QUADRANT_SPATIAL[i].elevation === 'bottom')).toBe(true);
  });

  it('uses equal-power gains that sum in energy', () => {
    const center = equalPowerGains(0);
    expect(center.left).toBeCloseTo(Math.SQRT1_2, 5);
    expect(center.right).toBeCloseTo(Math.SQRT1_2, 5);
    const left = equalPowerGains(-1);
    expect(left.left).toBeCloseTo(1, 5);
    expect(left.right).toBeCloseTo(0, 5);
  });

  it('lists every bundled cue id', () => {
    expect(CUE_IDS).toHaveLength(25);
  });
});
