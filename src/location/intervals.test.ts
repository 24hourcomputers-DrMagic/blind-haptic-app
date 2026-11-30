import { describe, expect, it } from 'vitest';

import {
  parseIntervalPhrase,
  parseLocationIntervalCommand,
  spokenIntervalLabel,
} from './intervals';

describe('location interval commands', () => {
  it('parses each supported interval and off', () => {
    expect(parseLocationIntervalCommand('set location updates to two minutes')).toBe('2m');
    expect(parseLocationIntervalCommand('set location updates to 30 seconds')).toBe('30s');
    expect(parseLocationIntervalCommand('set location updates to 60 seconds')).toBe('60s');
    expect(parseLocationIntervalCommand('location updates every five minutes')).toBe('5m');
    expect(parseLocationIntervalCommand('set location updates to ten minutes')).toBe('10m');
    expect(parseLocationIntervalCommand('turn off location updates')).toBe('off');
    expect(parseLocationIntervalCommand('stop location updates')).toBe('off');
  });

  it('ignores unrelated commands', () => {
    expect(parseLocationIntervalCommand('go home')).toBeNull();
    expect(parseIntervalPhrase('three hours')).toBeNull();
  });

  it('speaks a clear confirmation', () => {
    expect(spokenIntervalLabel('2m')).toContain('two minutes');
    expect(spokenIntervalLabel('off')).toContain('off');
  });
});
