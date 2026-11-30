import { describe, expect, it } from 'vitest';

import { parseVoiceCommand } from './commands';

describe('parseVoiceCommand', () => {
  it('parses the persistent navigation set', () => {
    expect(parseVoiceCommand('help')).toEqual({ type: 'help' });
    expect(parseVoiceCommand('repeat')).toEqual({ type: 'repeat' });
    expect(parseVoiceCommand('back')).toEqual({ type: 'back' });
    expect(parseVoiceCommand('go home')).toEqual({ type: 'home' });
  });

  it('parses lesson answers and movement', () => {
    expect(parseVoiceCommand('yes')).toEqual({ type: 'yes' });
    expect(parseVoiceCommand('yeah')).toEqual({ type: 'yes' });
    expect(parseVoiceCommand('nope')).toEqual({ type: 'no' });
    expect(parseVoiceCommand('next question')).toEqual({ type: 'next' });
    expect(parseVoiceCommand('skip')).toEqual({ type: 'skip' });
  });

  it('parses quadrants by number, position, and texture', () => {
    expect(parseVoiceCommand('quadrant one')).toEqual({ type: 'quadrant', index: 1 });
    expect(parseVoiceCommand('top right')).toEqual({ type: 'quadrant', index: 4 });
    expect(parseVoiceCommand('smooth')).toEqual({ type: 'quadrant', index: 1 });
    expect(parseVoiceCommand('letters w x y z')).toEqual({ type: 'group', groupId: 'wxyz' });
  });

  it('parses compose and description edits', () => {
    expect(parseVoiceCommand('compose')).toEqual({ type: 'compose' });
    expect(parseVoiceCommand('dictate')).toEqual({ type: 'dictate' });
    expect(parseVoiceCommand('offline')).toEqual({ type: 'offline' });
    expect(parseVoiceCommand('speak faster')).toEqual({ type: 'faster' });
  });

  it('parses find-my-phone commands', () => {
    expect(parseVoiceCommand('find my phone')).toEqual({ type: 'find-phone' });
    expect(parseVoiceCommand('help me find my phone')).toEqual({ type: 'find-phone' });
    expect(parseVoiceCommand('stop find my phone')).toEqual({ type: 'stop-find-phone' });
  });

  it('parses location update commands', () => {
    expect(parseVoiceCommand('where am I')).toEqual({ type: 'where-am-i' });
    expect(parseVoiceCommand('set location updates to two minutes')).toEqual({
      type: 'set-location-interval',
      interval: '2m',
    });
    expect(parseVoiceCommand('turn off location updates')).toEqual({
      type: 'set-location-interval',
      interval: 'off',
    });
  });

  it('returns unknown for other phrases', () => {
    expect(parseVoiceCommand('please send this to grandma')).toEqual({
      type: 'unknown',
      raw: 'please send this to grandma',
    });
  });
});
