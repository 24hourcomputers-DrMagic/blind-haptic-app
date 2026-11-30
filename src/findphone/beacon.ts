/**
 * In-app find-my-phone beacon. Plays only while this app is running.
 * It cannot ring a phone that is off, offline, or force-closed.
 */

export type BeaconState = {
  active: boolean;
  startedAt: number | null;
  pulses: number;
};

export function startBeacon(now: number): BeaconState {
  return { active: true, startedAt: now, pulses: 0 };
}

export function stopBeacon(): BeaconState {
  return { active: false, startedAt: null, pulses: 0 };
}

/** Pulse period in ms. Optional proximity 0-1 shortens the gap (find-me). */
export function beaconPulseGapMs(proximity = 0): number {
  const clamped = Math.max(0, Math.min(1, proximity));
  return Math.round(900 - clamped * 650);
}

export function tickBeacon(state: BeaconState, now: number, proximity = 0): {
  state: BeaconState;
  shouldPulse: boolean;
} {
  if (!state.active || state.startedAt === null) {
    return { state, shouldPulse: false };
  }
  const gap = beaconPulseGapMs(proximity);
  const elapsed = now - state.startedAt;
  const expected = Math.floor(elapsed / gap) + 1;
  if (expected > state.pulses) {
    return { state: { ...state, pulses: expected }, shouldPulse: true };
  }
  return { state, shouldPulse: false };
}

export const FIND_MY_PHONE_LIMITS =
  'Find my phone can play a loud beacon only while Haptic Letters is open. It cannot ring a phone that is turned off, in airplane mode, or force-closed. To ring a phone that is locked or in another room with the app closed, use Apple Find My or Google Find Hub, or a parent-triggered ring if you have set that up.';
