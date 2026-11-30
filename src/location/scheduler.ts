import { intervalMs, type LocationIntervalId } from './intervals';

/** About 25 meters — walking a short way should not retrigger a full announcement. */
export const MEANINGFUL_MOVE_METERS = 25;

export type LocationFix = {
  latitude: number;
  longitude: number;
  address: string;
  at: number;
};

export type SpeechPriority = 'sos' | 'hazard' | 'directions' | 'location' | 'general';

const PRIORITY_RANK: Record<SpeechPriority, number> = {
  sos: 0,
  hazard: 1,
  directions: 2,
  location: 3,
  general: 4,
};

export type LocationSchedulerState = {
  intervalId: LocationIntervalId;
  lastSpokenAt: number | null;
  lastSpokenAddress: string | null;
  lastSpokenLatitude: number | null;
  lastSpokenLongitude: number | null;
  /** Periodic read-outs stay quiet until this timestamp. */
  pauseUntil: number;
};

export function createLocationScheduler(
  intervalId: LocationIntervalId = 'off',
): LocationSchedulerState {
  return {
    intervalId,
    lastSpokenAt: null,
    lastSpokenAddress: null,
    lastSpokenLatitude: null,
    lastSpokenLongitude: null,
    pauseUntil: 0,
  };
}

export function setIntervalId(
  state: LocationSchedulerState,
  intervalId: LocationIntervalId,
): LocationSchedulerState {
  return { ...state, intervalId };
}

/**
 * Pause periodic location speech while a higher-priority announcement
 * is playing (SOS, camera-nav hazards, turn-by-turn).
 */
export function pauseForUrgentSpeech(
  state: LocationSchedulerState,
  now: number,
  durationMs: number,
): LocationSchedulerState {
  return { ...state, pauseUntil: Math.max(state.pauseUntil, now + durationMs) };
}

export function isHigherPriority(incoming: SpeechPriority, current: SpeechPriority | null): boolean {
  if (current === null) return true;
  return PRIORITY_RANK[incoming] < PRIORITY_RANK[current];
}

/** Location must not interrupt SOS, hazards, or directions. */
export function canSpeakLocationNow(
  currentAnnouncement: SpeechPriority | null,
  state: LocationSchedulerState,
  now: number,
): boolean {
  if (state.intervalId === 'off') return false;
  if (now < state.pauseUntil) return false;
  // Periodic location never overlaps speech that is already playing,
  // and never preempts SOS, hazards, or directions.
  if (currentAnnouncement !== null) {
    return false;
  }
  return true;
}

export function haversineMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earth = 6371000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * earth * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function normalizeAddress(address: string): string {
  return address.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

export function hasMovedMeaningfully(
  state: LocationSchedulerState,
  fix: LocationFix,
): boolean {
  if (state.lastSpokenLatitude === null || state.lastSpokenLongitude === null) {
    return true;
  }
  const moved = haversineMeters(
    { latitude: state.lastSpokenLatitude, longitude: state.lastSpokenLongitude },
    fix,
  );
  if (moved >= MEANINGFUL_MOVE_METERS) return true;
  if (state.lastSpokenAddress && normalizeAddress(state.lastSpokenAddress) !== normalizeAddress(fix.address)) {
    return true;
  }
  return false;
}

export function phraseLocation(state: LocationSchedulerState, fix: LocationFix): string {
  const address = fix.address.trim() || 'an unknown place';
  if (!hasMovedMeaningfully(state, fix) && state.lastSpokenAddress) {
    return `Still at ${address}.`;
  }
  return `You are at ${address}.`;
}

export type PeriodicResult = {
  state: LocationSchedulerState;
  phrase: string | null;
};

/**
 * Decide whether a periodic location announcement should play.
 * `where am I` should call `speakOnDemand` instead, which is not rate-limited
 * by the interval but still yields to urgent speech.
 */
export function tickPeriodicLocation(
  state: LocationSchedulerState,
  fix: LocationFix,
  now: number,
  currentAnnouncement: SpeechPriority | null = null,
): PeriodicResult {
  if (!canSpeakLocationNow(currentAnnouncement, state, now)) {
    return { state, phrase: null };
  }
  const gap = intervalMs(state.intervalId);
  if (gap <= 0) {
    return { state, phrase: null };
  }
  if (state.lastSpokenAt !== null && now - state.lastSpokenAt < gap) {
    return { state, phrase: null };
  }
  const phrase = phraseLocation(state, fix);
  return {
    phrase,
    state: {
      ...state,
      lastSpokenAt: now,
      lastSpokenAddress: fix.address,
      lastSpokenLatitude: fix.latitude,
      lastSpokenLongitude: fix.longitude,
    },
  };
}

export function speakOnDemand(
  state: LocationSchedulerState,
  fix: LocationFix,
  now: number,
  currentAnnouncement: SpeechPriority | null = null,
): PeriodicResult {
  if (currentAnnouncement === 'sos' || currentAnnouncement === 'hazard') {
    return { state, phrase: null };
  }
  const phrase = `You are at ${fix.address.trim() || 'an unknown place'}.`;
  return {
    phrase,
    state: {
      ...state,
      lastSpokenAt: now,
      lastSpokenAddress: fix.address,
      lastSpokenLatitude: fix.latitude,
      lastSpokenLongitude: fix.longitude,
    },
  };
}
