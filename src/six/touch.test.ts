import { describe, expect, it } from 'vitest';

import { SECOND_TAP_MS, onTouchDown, startTouchState } from './touch';

describe('spoken response and second-tap activation', () => {
  it('always requests an immediate name announcement on touch-down', () => {
    const first = onTouchDown(startTouchState(), 1, 0);
    expect(first.speakName).toBe(true);
    expect(first.activate).toBe(false);
    const second = onTouchDown(first.state, 2, 100);
    expect(second.speakName).toBe(true);
    expect(second.activate).toBe(false);
  });

  it('activates on a second tap of the same quadrant', () => {
    const first = onTouchDown(startTouchState(), 1, 0);
    const second = onTouchDown(first.state, 1, 400);
    expect(second.activate).toBe(true);
    expect(second.speakName).toBe(true);
  });

  it('does not activate if the second tap is too late or a different quadrant', () => {
    const first = onTouchDown(startTouchState(), 1, 0);
    expect(onTouchDown(first.state, 1, SECOND_TAP_MS + 1).activate).toBe(false);
    expect(onTouchDown(first.state, 3, 200).activate).toBe(false);
  });

  it('starts an SOS hold only on Help (quadrant 6) for a first tap', () => {
    expect(onTouchDown(startTouchState(), 6, 0).startHold).toBe(true);
    expect(onTouchDown(startTouchState(), 1, 0).startHold).toBe(false);
    const first = onTouchDown(startTouchState(), 6, 0);
    expect(onTouchDown(first.state, 6, 300).startHold).toBe(false);
  });
});
