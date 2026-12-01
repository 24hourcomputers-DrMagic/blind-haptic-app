import { describe, expect, it } from 'vitest';

import {
  adaptiveInterval,
  describeStats,
  downscaleSize,
  luminanceFromRgba,
  motionFromRgba,
  shouldAnnounce,
  startPolicy,
  warmthFromRgba,
} from './describe';

describe('descriptive frame hints', () => {
  it('downscales to a max edge and adapts the interval', () => {
    expect(downscaleSize(1280, 720, 160)).toEqual({ width: 160, height: 90 });
    expect(downscaleSize(80, 60, 160)).toEqual({ width: 80, height: 60 });
    expect(adaptiveInterval(300)).toBeGreaterThan(2500);
    expect(adaptiveInterval(20)).toBeLessThan(2500);
  });

  it('describes brightness and motion, and avoids repeating the same line too soon', () => {
    const dark = describeStats({ width: 8, height: 8, brightness: 0.05, motion: 0, warmth: 0 }, 'describe');
    expect(dark).toMatch(/dark/i);
    const lights = describeStats({ width: 8, height: 8, brightness: 0.9, motion: 0, warmth: 0 }, 'lights');
    expect(lights).toMatch(/bright/i);
    const person = describeStats({ width: 8, height: 8, brightness: 0.5, motion: 0, warmth: 0 }, 'person');
    expect(person).toMatch(/not have a reliable object detector/i);
    let policy = startPolicy();
    const first = shouldAnnounce(policy, dark, 1000);
    expect(first.speak).toBe(true);
    policy = first.policy;
    expect(shouldAnnounce(policy, dark, 1200).speak).toBe(false);
    expect(shouldAnnounce(policy, lights, 1200).speak).toBe(false);
    expect(shouldAnnounce(policy, lights, 1000 + policy.minIntervalMs).speak).toBe(true);
  });

  it('computes luminance, warmth, and motion from pixel buffers', () => {
    const black = [0, 0, 0, 255, 0, 0, 0, 255];
    const white = [255, 255, 255, 255, 255, 255, 255, 255];
    const red = [255, 0, 0, 255];
    expect(luminanceFromRgba(black)).toBeCloseTo(0, 5);
    expect(luminanceFromRgba(white)).toBeCloseTo(1, 5);
    expect(motionFromRgba(white, black)).toBeGreaterThan(0.9);
    expect(warmthFromRgba(red)).toBeGreaterThan(0.5);
  });
});
