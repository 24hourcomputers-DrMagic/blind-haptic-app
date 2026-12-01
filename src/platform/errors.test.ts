import { describe, expect, it } from 'vitest';

import { SPOKEN_ERRORS, spokenError } from './errors';

describe('spoken error catalog', () => {
  it('has a recoverable, non-empty message for every known failure', () => {
    for (const id of Object.keys(SPOKEN_ERRORS) as (keyof typeof SPOKEN_ERRORS)[]) {
      const text = spokenError(id);
      expect(text.length).toBeGreaterThan(8);
      expect(text.endsWith('.') || text.endsWith('?')).toBe(true);
    }
    expect(Object.keys(SPOKEN_ERRORS).length).toBeGreaterThanOrEqual(14);
  });
});
