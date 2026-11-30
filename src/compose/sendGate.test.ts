import { describe, expect, it } from 'vitest';

import {
  buildReadback,
  canSend,
  messageBodyWithAltText,
  reduceSend,
  shouldDispatchSend,
  startCompose,
} from './sendGate';

const recipient = {
  name: 'Alex',
  address: 'alex@example.com',
  channel: 'email' as const,
};

describe('send confirmation gate', () => {
  it('does not dispatch send until an explicit yes after read-back', () => {
    let state = startCompose();
    expect(shouldDispatchSend(state)).toBe(false);
    state = reduceSend(state, { type: 'set-recipient', recipient });
    state = reduceSend(state, { type: 'set-body', body: 'Hello from me' });
    state = reduceSend(state, { type: 'skip-photo' });
    expect(state.step).toBe('awaiting-confirm');
    expect(shouldDispatchSend(state)).toBe(false);
    if (state.step === 'awaiting-confirm') {
      expect(state.spoken.toLowerCase()).toContain('ready to send to');
      expect(state.spoken.toLowerCase()).toContain('say yes to send');
    }
    const confirmed = reduceSend(state, { type: 'yes' });
    expect(confirmed.step).toBe('sending');
    expect(shouldDispatchSend(confirmed)).toBe(true);
    const again = reduceSend(confirmed, { type: 'yes' });
    expect(again.step).toBe('sending');
  });

  it('cancels without sending when the user says no', () => {
    let state = startCompose();
    state = reduceSend(state, { type: 'set-recipient', recipient });
    state = reduceSend(state, { type: 'set-body', body: 'Hello' });
    state = reduceSend(state, { type: 'skip-photo' });
    state = reduceSend(state, { type: 'no' });
    expect(state.step).toBe('cancelled');
    expect(shouldDispatchSend(state)).toBe(false);
  });

  it('refuses to send a draft with no recipient or body', () => {
    expect(canSend({ recipient: null, body: 'Hi', photo: null })).toBe(false);
    expect(canSend({ recipient, body: '', photo: null })).toBe(false);
    expect(canSend({ recipient, body: 'Hi', photo: null })).toBe(true);
    expect(buildReadback({ recipient, body: 'Hi', photo: null })).toContain('Alex');
  });

  it('includes the confirmed photo description in the message body', () => {
    const body = messageBodyWithAltText({
      recipient,
      body: 'Look at this',
      photo: {
        uri: 'file://photo.jpg',
        text: 'A dog in a park',
        source: 'voice',
        leftDevice: false,
      },
    });
    expect(body).toContain('Look at this');
    expect(body).toContain('A dog in a park');
  });
});
