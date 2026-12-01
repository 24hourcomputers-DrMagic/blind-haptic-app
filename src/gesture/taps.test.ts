import { describe, expect, it } from 'vitest';

import { CAMERA_OPEN_GRACE_MS, MULTI_TAP_MS, SECOND_PRESS_MS } from '../panel/buttons';
import {
  commitStageTaps,
  onButtonTap,
  onStageTap,
  shouldIgnoreCameraClose,
  startGestureState,
} from './taps';

describe('button second-press', () => {
  it('announces on every press and activates only on a second press of the same button', () => {
    const first = onButtonTap(startGestureState(), 'camera', 0);
    expect(first.announce).toBe(true);
    expect(first.activate).toBe(false);
    const second = onButtonTap(first.state, 'camera', 400);
    expect(second.activate).toBe(true);
    expect(onButtonTap(first.state, 'camera', SECOND_PRESS_MS + 1).activate).toBe(false);
    expect(onButtonTap(first.state, 'read', 200).activate).toBe(false);
  });
});

describe('stage multi-tap', () => {
  it('commits a single tap after the window, three taps as a photo, four as record', () => {
    let state = startGestureState();
    state = onStageTap(state, 0).state;
    expect(commitStageTaps(state, MULTI_TAP_MS - 1).commit.kind).toBe('none');
    expect(commitStageTaps(state, MULTI_TAP_MS).commit.kind).toBe('single');

    state = startGestureState();
    state = onStageTap(state, 0).state;
    state = onStageTap(state, 100).state;
    state = onStageTap(state, 200).state;
    expect(commitStageTaps(state, 200 + MULTI_TAP_MS).commit.kind).toBe('photo');

    state = startGestureState();
    for (const t of [0, 80, 160, 240]) state = onStageTap(state, t).state;
    expect(commitStageTaps(state, 240 + MULTI_TAP_MS).commit.kind).toBe('record');
  });
});

describe('camera open grace', () => {
  it('ignores a close during the grace period of the opening tap, then allows it', () => {
    expect(shouldIgnoreCameraClose(1000, 1000 + CAMERA_OPEN_GRACE_MS - 1, CAMERA_OPEN_GRACE_MS)).toBe(true);
    expect(shouldIgnoreCameraClose(1000, 1000 + CAMERA_OPEN_GRACE_MS, CAMERA_OPEN_GRACE_MS)).toBe(false);
  });
});
