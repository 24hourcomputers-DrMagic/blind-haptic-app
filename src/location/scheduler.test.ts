import { describe, expect, it } from 'vitest';

import {
  canSpeakLocationNow,
  createLocationScheduler,
  hasMovedMeaningfully,
  isHigherPriority,
  pauseForUrgentSpeech,
  phraseLocation,
  setIntervalId,
  speakOnDemand,
  tickPeriodicLocation,
  type LocationFix,
} from './scheduler';

function fix(partial: Partial<LocationFix> = {}): LocationFix {
  return {
    latitude: 49.2827,
    longitude: -123.1207,
    address: '999 Canada Place, Vancouver',
    at: 0,
    ...partial,
  };
}

describe('periodic location interval timing', () => {
  it('does not speak when the interval is off', () => {
    const state = createLocationScheduler('off');
    const result = tickPeriodicLocation(state, fix(), 60_000);
    expect(result.phrase).toBeNull();
  });

  it('speaks at the first eligible tick, then waits the full interval', () => {
    let state = createLocationScheduler('30s');
    const first = tickPeriodicLocation(state, fix(), 1_000);
    expect(first.phrase).toBe('You are at 999 Canada Place, Vancouver.');
    state = first.state;
    const early = tickPeriodicLocation(state, fix({ at: 20_000 }), 20_000);
    expect(early.phrase).toBeNull();
    const due = tickPeriodicLocation(state, fix({ at: 31_000 }), 31_000);
    expect(due.phrase).toBe('Still at 999 Canada Place, Vancouver.');
  });

  it('uses 2 minute and 10 minute gaps', () => {
    const two = tickPeriodicLocation(createLocationScheduler('2m'), fix(), 0);
    const tooSoon = tickPeriodicLocation(two.state, fix(), 119_000);
    expect(tooSoon.phrase).toBeNull();
    const ready = tickPeriodicLocation(two.state, fix(), 120_000);
    expect(ready.phrase).not.toBeNull();

    const ten = tickPeriodicLocation(createLocationScheduler('10m'), fix(), 0);
    expect(tickPeriodicLocation(ten.state, fix(), 599_000).phrase).toBeNull();
    expect(tickPeriodicLocation(ten.state, fix(), 600_000).phrase).not.toBeNull();
  });
});

describe('pause when higher-priority announcements are active', () => {
  it('does not speak location during SOS, hazards, or directions', () => {
    const state = createLocationScheduler('30s');
    expect(canSpeakLocationNow('sos', state, 5_000)).toBe(false);
    expect(canSpeakLocationNow('hazard', state, 5_000)).toBe(false);
    expect(canSpeakLocationNow('directions', state, 5_000)).toBe(false);
    expect(tickPeriodicLocation(state, fix(), 5_000, 'hazard').phrase).toBeNull();
    expect(tickPeriodicLocation(state, fix(), 5_000, 'general').phrase).toBeNull();
  });

  it('stays quiet until a pause window ends, then speaks', () => {
    let state = setIntervalId(createLocationScheduler(), '60s');
    state = pauseForUrgentSpeech(state, 1_000, 4_000);
    expect(tickPeriodicLocation(state, fix(), 3_000).phrase).toBeNull();
    const after = tickPeriodicLocation(state, fix(), 5_000);
    expect(after.phrase).toBe('You are at 999 Canada Place, Vancouver.');
  });

  it('ranks SOS and hazards above directions, and directions above location', () => {
    expect(isHigherPriority('sos', 'location')).toBe(true);
    expect(isHigherPriority('hazard', 'directions')).toBe(true);
    expect(isHigherPriority('location', 'directions')).toBe(false);
    expect(isHigherPriority('location', 'sos')).toBe(false);
  });

  it('does not let on-demand where-am-I interrupt SOS or hazards', () => {
    const state = createLocationScheduler('off');
    expect(speakOnDemand(state, fix(), 1, 'sos').phrase).toBeNull();
    expect(speakOnDemand(state, fix(), 1, 'hazard').phrase).toBeNull();
    expect(speakOnDemand(state, fix(), 1, null).phrase).toContain('You are at');
  });
});

describe('de-duplicating unchanged location', () => {
  it('says still at the same address when the user has not moved meaningfully', () => {
    const first = tickPeriodicLocation(createLocationScheduler('30s'), fix(), 0);
    const almostSame = fix({
      latitude: 49.2827 + 0.00005,
      longitude: -123.1207,
      at: 30_000,
    });
    expect(hasMovedMeaningfully(first.state, almostSame)).toBe(false);
    const second = tickPeriodicLocation(first.state, almostSame, 30_000);
    expect(second.phrase).toBe('Still at 999 Canada Place, Vancouver.');
  });

  it('speaks a fresh sentence when the address changes', () => {
    const first = tickPeriodicLocation(createLocationScheduler('30s'), fix(), 0);
    const moved = fix({
      latitude: 49.29,
      longitude: -123.13,
      address: 'Granville Street, Vancouver',
      at: 30_000,
    });
    expect(hasMovedMeaningfully(first.state, moved)).toBe(true);
    const second = tickPeriodicLocation(first.state, moved, 30_000);
    expect(second.phrase).toBe('You are at Granville Street, Vancouver.');
  });
});
