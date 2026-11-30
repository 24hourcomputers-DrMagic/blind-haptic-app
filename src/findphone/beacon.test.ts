import { describe, expect, it } from 'vitest';

import { beaconPulseGapMs, startBeacon, stopBeacon, tickBeacon } from './beacon';

describe('find-my-phone beacon', () => {
  it('pulses after start and stops cleanly', () => {
    const started = startBeacon(0);
    expect(started.active).toBe(true);
    const first = tickBeacon(started, 0);
    expect(first.shouldPulse).toBe(true);
    const later = tickBeacon(first.state, 200);
    expect(later.shouldPulse).toBe(false);
    const next = tickBeacon(later.state, 950);
    expect(next.shouldPulse).toBe(true);
    expect(stopBeacon().active).toBe(false);
  });

  it('pulses faster as proximity increases', () => {
    expect(beaconPulseGapMs(1)).toBeLessThan(beaconPulseGapMs(0));
  });
});
