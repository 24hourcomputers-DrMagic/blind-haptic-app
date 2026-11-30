import { describe, expect, it } from 'vitest';

import {
  canAttachPhoto,
  reduceDescription,
  startDescription,
} from './descriptionFlow';

describe('photo description confirm/edit state machine', () => {
  it('warns that an online description leaves the device before describing', () => {
    let state = reduceDescription(startDescription(), { type: 'choose', uri: 'file://photo.jpg' });
    state = reduceDescription(state, { type: 'request-online' });
    expect(state.step).toBe('privacy-warning');
    if (state.step === 'privacy-warning') {
      expect(state.spoken.toLowerCase()).toContain('off the device');
      expect(state.spoken.toLowerCase()).toContain('people are sensitive');
    }
    expect(canAttachPhoto(state)).toBe(false);
  });

  it('does not confirm until the user says yes to the spoken description', () => {
    let state = reduceDescription(startDescription(), { type: 'choose', uri: 'file://photo.jpg' });
    state = reduceDescription(state, { type: 'request-online' });
    state = reduceDescription(state, { type: 'yes' });
    expect(state.step).toBe('describing');
    state = reduceDescription(state, {
      type: 'described',
      text: 'A cat on a mat',
      mode: 'online',
      leftDevice: true,
    });
    expect(state.step).toBe('review');
    expect(canAttachPhoto(state)).toBe(false);
    state = reduceDescription(state, { type: 'yes' });
    expect(state.step).toBe('confirmed');
    expect(canAttachPhoto(state)).toBe(true);
    if (state.step === 'confirmed') {
      expect(state.draft.leftDevice).toBe(true);
      expect(state.draft.text).toBe('A cat on a mat');
    }
  });

  it('lets the user dictate a replacement after no, edit, or dictate', () => {
    let state = reduceDescription(startDescription(), { type: 'choose', uri: 'file://photo.jpg' });
    state = reduceDescription(state, { type: 'request-offline' });
    expect(state.step).toBe('dictating');
    state = reduceDescription(state, { type: 'dictated', text: 'My red ball' });
    expect(state.step).toBe('review');
    state = reduceDescription(state, { type: 'edit' });
    expect(state.step).toBe('dictating');
    state = reduceDescription(state, { type: 'dictated', text: 'A red ball on the floor' });
    state = reduceDescription(state, { type: 'yes' });
    expect(canAttachPhoto(state)).toBe(true);
    if (state.step === 'confirmed') {
      expect(state.draft.source).toBe('voice');
      expect(state.draft.leftDevice).toBe(false);
      expect(state.draft.text).toBe('A red ball on the floor');
    }
  });

  it('falls back to dictation when the describer fails', () => {
    let state = reduceDescription(startDescription(), { type: 'choose', uri: 'file://photo.jpg' });
    state = reduceDescription(state, { type: 'request-online' });
    state = reduceDescription(state, { type: 'yes' });
    state = reduceDescription(state, { type: 'describe-failed', reason: 'offline' });
    expect(state.step).toBe('dictating');
    expect(canAttachPhoto(state)).toBe(false);
  });
});
