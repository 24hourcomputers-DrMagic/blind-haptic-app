import { MULTI_TAP_MS, SECOND_PRESS_MS, type ButtonId } from '../panel/buttons';

export type TapKind = 'button' | 'stage';

export type GestureState = {
  lastKind: TapKind | null;
  lastId: ButtonId | null;
  lastAt: number;
  stageCount: number;
  stageStartedAt: number;
};

export function startGestureState(): GestureState {
  return { lastKind: null, lastId: null, lastAt: 0, stageCount: 0, stageStartedAt: 0 };
}

export type ButtonTapResult = {
  state: GestureState;
  announce: true;
  activate: boolean;
  isSecond: boolean;
};

export function onButtonTap(state: GestureState, id: ButtonId, now: number): ButtonTapResult {
  const isSecond =
    state.lastKind === 'button' && state.lastId === id && now - state.lastAt <= SECOND_PRESS_MS;
  return {
    state: {
      lastKind: 'button',
      lastId: id,
      lastAt: now,
      stageCount: 0,
      stageStartedAt: 0,
    },
    announce: true,
    activate: isSecond,
    isSecond,
  };
}

export type StageTapUpdate = {
  state: GestureState;
  /** True when the multi-tap window should be started or extended. */
  pending: boolean;
};

export function onStageTap(state: GestureState, now: number): StageTapUpdate {
  const inWindow = state.stageCount > 0 && now - state.stageStartedAt <= MULTI_TAP_MS;
  const count = inWindow ? state.stageCount + 1 : 1;
  const startedAt = inWindow ? state.stageStartedAt : now;
  return {
    state: {
      lastKind: 'stage',
      lastId: null,
      lastAt: now,
      stageCount: count,
      stageStartedAt: startedAt,
    },
    pending: true,
  };
}

export type StageCommit =
  | { kind: 'single' }
  | { kind: 'photo' }
  | { kind: 'record' }
  | { kind: 'none' };

export function commitStageTaps(state: GestureState, now: number): { state: GestureState; commit: StageCommit } {
  if (state.stageCount <= 0) {
    return { state, commit: { kind: 'none' } };
  }
  if (now - state.stageStartedAt < MULTI_TAP_MS) {
    return { state, commit: { kind: 'none' } };
  }
  const count = state.stageCount;
  const cleared: GestureState = { ...state, stageCount: 0, stageStartedAt: 0 };
  if (count >= 4) return { state: cleared, commit: { kind: 'record' } };
  if (count === 3) return { state: cleared, commit: { kind: 'photo' } };
  if (count === 1) return { state: cleared, commit: { kind: 'single' } };
  return { state: cleared, commit: { kind: 'none' } };
}

export function shouldIgnoreCameraClose(openedAt: number, now: number, graceMs: number): boolean {
  return now - openedAt < graceMs;
}
