import { describe, expect, it } from 'vitest';

import { parseSixCommand } from './commands';

describe('six-quadrant spoken commands', () => {
  it('maps simple words to roles', () => {
    expect(parseSixCommand('letters')).toEqual({ type: 'activate', role: 'letters' });
    expect(parseSixCommand('yes')).toEqual({ type: 'activate', role: 'yes' });
    expect(parseSixCommand('where am I')).toEqual({ type: 'activate', role: 'help' });
    expect(parseSixCommand('no')).toEqual({ type: 'no' });
    expect(parseSixCommand('set my emergency contact')).toEqual({ type: 'set-contact' });
    expect(parseSixCommand('call 911')).toEqual({ type: 'call-911' });
  });
});
