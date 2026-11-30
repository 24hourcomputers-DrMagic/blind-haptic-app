import { describe, expect, it } from 'vitest';

import {
  clampSensitivity,
  confirmWakePhrase,
  createUnavailableWakeEngine,
  defaultWakeWordSettings,
} from './wakeWord';

describe('wake word settings', () => {
  it('starts opt-in and off', () => {
    const settings = defaultWakeWordSettings();
    expect(settings.enabled).toBe(false);
    expect(settings.micConsent).toBe(false);
  });

  it('clamps sensitivity and confirms a spoken phrase', () => {
    expect(clampSensitivity(1.7)).toBe(1);
    expect(clampSensitivity(-1)).toBe(0);
    expect(confirmWakePhrase('Hey Letters')).toContain('hey letters');
  });

  it('reports the bundled engine as unavailable', async () => {
    const engine = createUnavailableWakeEngine();
    expect(await engine.isAvailable()).toBe(false);
  });
});
