import type { SixId } from './hitMap';
import { SOS_HOLD_QUADRANT } from './mapping';

/** A second tap on the same quadrant within this window activates it. */
export const SECOND_TAP_MS = 900;

export type TouchState = {
  lastId: SixId | null;
  lastAt: number;
  announced: boolean;
};

export function startTouchState(): TouchState {
  return { lastId: null, lastAt: 0, announced: false };
}

export type TouchDownResult = {
  state: TouchState;
  /** Always true: speech must start immediately on touch-down. */
  speakName: true;
  activate: boolean;
  /** Start the SOS hold timer (Help only, and not when this tap already activates Help). */
  startHold: boolean;
};

/**
 * First touch-down always announces the quadrant.
 * A second touch-down on the same quadrant within SECOND_TAP_MS activates it.
 */
export function onTouchDown(state: TouchState, id: SixId, now: number): TouchDownResult {
  const isSecond =
    state.lastId === id && now - state.lastAt <= SECOND_TAP_MS && state.announced;
  if (isSecond) {
    return {
      state: { lastId: id, lastAt: now, announced: true },
      speakName: true,
      activate: true,
      startHold: false,
    };
  }
  return {
    state: { lastId: id, lastAt: now, announced: true },
    speakName: true,
    activate: false,
    startHold: id === SOS_HOLD_QUADRANT,
  };
}

export function onTouchUpCancelHold(): { startHold: false } {
  return { startHold: false };
}
