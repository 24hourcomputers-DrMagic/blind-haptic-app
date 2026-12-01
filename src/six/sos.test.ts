import { describe, expect, it } from 'vitest';

import { SOS_HOLD_MS } from './mapping';
import {
  parseSpokenPhone,
  reduceSos,
  startSosState,
  type SosEffect,
} from './sos';

function types(effects: SosEffect[]): string[] {
  return effects.map((effect) => effect.type);
}

describe('SOS hold, activation, and cancel', () => {
  it('does not activate if the hold is released early', () => {
    let { state } = reduceSos(startSosState(), { type: 'hold-start', now: 0 });
    expect(state.step).toBe('holding');
    const ended = reduceSos(state, { type: 'hold-end', now: SOS_HOLD_MS - 1 });
    expect(ended.state.step).toBe('idle');
    expect(ended.state.beaconOn).toBe(false);
  });

  it('activates after a 2 second hold, speaks, and starts the beacon', () => {
    let { state } = reduceSos(startSosState(), { type: 'hold-start', now: 0 });
    const started = reduceSos(state, { type: 'hold-tick', now: SOS_HOLD_MS });
    expect(started.state.step).toBe('active');
    expect(started.state.beaconOn).toBe(true);
    expect(types(started.effects)).toContain('start-beacon');
    expect(types(started.effects)).toContain('speak');
    const speech = started.effects.find((effect) => effect.type === 'speak');
    if (speech && speech.type === 'speak') {
      expect(speech.urgent).toBe(true);
      expect(speech.text.toLowerCase()).toContain('sos is active');
    }
  });

  it('cancels from active and stops the beacon', () => {
    let { state } = reduceSos(startSosState(), { type: 'hold-start', now: 0 });
    state = reduceSos(state, { type: 'hold-tick', now: SOS_HOLD_MS }).state;
    const cancelled = reduceSos(state, { type: 'cancel' });
    expect(cancelled.state.step).toBe('idle');
    expect(types(cancelled.effects)).toContain('stop-beacon');
    expect(cancelled.state.lastSpoken.toLowerCase()).toContain('cancelled');
  });
});

describe('SOS call options and fallbacks', () => {
  function active() {
    let { state } = reduceSos(startSosState(), { type: 'hold-start', now: 0 });
    return reduceSos(state, { type: 'hold-tick', now: SOS_HOLD_MS }).state;
  }

  it('dials 911 when requested', () => {
    const result = reduceSos(active(), { type: 'call-911' });
    expect(result.effects).toContainEqual({ type: 'dial', number: '911' });
  });

  it('offers 911 and to set a contact when none is saved', () => {
    const result = reduceSos(active(), { type: 'call-contact' });
    expect(result.state.step).toBe('awaiting-contact');
    expect(types(result.effects)).toContain('listen-for-contact');
    expect(result.state.lastSpoken.toLowerCase()).toContain('no emergency contact');
    expect(result.state.lastSpoken.toLowerCase()).toContain('911');
  });

  it('dials a saved contact', () => {
    const start = startSosState({ name: 'Alex', phone: '6045551212' });
    let { state } = reduceSos(start, { type: 'hold-start', now: 0 });
    state = reduceSos(state, { type: 'hold-tick', now: SOS_HOLD_MS }).state;
    const result = reduceSos(state, { type: 'call-contact' });
    expect(result.effects).toContainEqual({ type: 'dial', number: '6045551212' });
  });

  it('shares a location message through the composer, and speaks a permission fallback', () => {
    const located = reduceSos(active(), {
      type: 'location-ready',
      address: '999 Canada Place, Vancouver',
      mapsUrl: 'https://maps.google.com/?q=49.28,-123.12',
    });
    const sms = located.effects.find((effect) => effect.type === 'open-sms');
    expect(sms).toBeTruthy();
    if (sms && sms.type === 'open-sms') {
      expect(sms.body).toContain('999 Canada Place');
      expect(sms.body).toContain('maps.google.com');
    }
    expect(located.state.lastSpoken.toLowerCase()).toContain('tap send');

    const denied = reduceSos(active(), { type: 'location-denied' });
    expect(denied.state.lastSpoken.toLowerCase()).toContain('could not get your location');
    expect(denied.state.lastSpoken.toLowerCase()).toContain('911');
  });

  it('parses a spoken phone number', () => {
    expect(parseSpokenPhone('six zero four five five five one two one two')).toBe('6045551212');
    expect(parseSpokenPhone('hello')).toBeNull();
  });
});
