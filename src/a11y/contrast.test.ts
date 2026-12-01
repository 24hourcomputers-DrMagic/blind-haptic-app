import { describe, expect, it } from 'vitest';

import { colors } from '../theme';
import { auditContrast, contrastRatio, meetsContrast } from './contrast';

describe('WCAG contrast', () => {
  const pairs = [
    { name: 'body text on background', foreground: colors.text, background: colors.background, minimum: 7 },
    { name: 'body text on surface', foreground: colors.text, background: colors.surface, minimum: 7 },
    { name: 'muted text on background', foreground: colors.textMuted, background: colors.background, minimum: 7 },
    { name: 'caption on accent', foreground: colors.accentText, background: colors.accent, minimum: 4.5 },
    { name: 'danger on background', foreground: colors.danger, background: colors.background, minimum: 4.5 },
    { name: 'focus on background', foreground: colors.focus, background: colors.background, minimum: 4.5 },
    { name: 'accent as large text only on background', foreground: colors.accent, background: colors.background, minimum: 3 },
  ];

  it('meets the documented minima for the theme pairs we actually use', () => {
    const results = auditContrast(pairs);
    for (const result of results) {
      expect(result.pass, `${result.name} ratio ${result.ratio.toFixed(2)} < ${result.minimum}`).toBe(true);
    }
    expect(meetsContrast(colors.text, colors.background, 4.5)).toBe(true);
    expect(contrastRatio(colors.text, colors.background)).toBeGreaterThan(7);
  });
});
