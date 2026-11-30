import { describe, expect, it } from 'vitest';

import { SOS_CANCEL_WINDOW_MS, SOS_HOLD_MS, reduceSos, startSos, buildSosMessage } from './flow';

describe('SOS confirmation gate', () => {
  it('ignores a short hold and requires a 3 second hold or a voice SOS plus yes', () => {
    let state = reduceSos(startSos(), { type: 'hold-start', now: 0 });
    state = reduceSos(state, { type: 'hold-end', now: 500 });
    expect(state.step).toBe('idle');

    state = reduceSos(startSos(), { type: 'hold-start', now: 0 });
    state = reduceSos(state, { type: 'hold-end', now: SOS_HOLD_MS });
    expect(state.step).toBe('confirm');

    state = reduceSos(startSos(), { type: 'voice-sos', now: 10_000 });
    expect(state.step).toBe('confirm');
    state = reduceSos(state, { type: 'yes', now: 10_000 + SOS_CANCEL_WINDOW_MS + 1 });
    expect(state.step).toBe('cancelled');
  });

  it('never includes a silent-send path; ready state only opens a composer', () => {
    let state = reduceSos(startSos(), { type: 'voice-sos', now: 0 });
    state = reduceSos(state, { type: 'yes', now: 100 });
    expect(state.step).toBe('locating');
    state = reduceSos(state, {
      type: 'located',
      location: { latitude: 49.28, longitude: -123.12, address: 'Vancouver' },
    });
    expect(state.step).toBe('ready');
    if (state.step === 'ready') {
      expect(state.message).toContain('not a 911 call');
      expect(buildSosMessage(state.location)).toContain('maps.google.com');
    }
  });
});
