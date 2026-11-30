/**
 * Design tokens for Haptic Letters.
 *
 * Brand palette: near-black #0a0a0b, silver #d7dbe2, teal accent #2ec4b6.
 * Text colors are chosen so body and muted copy meet WCAG AAA (7:1)
 * on the near-black background. Teal is for accents and large controls,
 * not for small body text.
 */
export const colors = {
  background: '#0a0a0b',
  surface: '#16161a',
  surfaceRaised: '#1f1f24',
  border: '#d7dbe2',
  silver: '#d7dbe2',
  text: '#d7dbe2',
  textMuted: '#c5cad1',
  accent: '#2ec4b6',
  accentText: '#032422',
  danger: '#ff8a8a',
  focus: '#ffe066',
} as const;

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

/** Minimum touch target, in density-independent pixels. */
export const touchMin = 56;

/**
 * Type scale. The system UI font (San Francisco / Roboto / UI sans)
 * is used so text stays native, sharp at every density, and familiar
 * to screen-reader users. Sizes are large enough for low-vision testers.
 */
export const typography = {
  fontFamily: 'System',
  caption: { fontSize: 14, lineHeight: 20, fontWeight: '500' as const },
  body: { fontSize: 18, lineHeight: 26, fontWeight: '500' as const },
  subtitle: { fontSize: 20, lineHeight: 28, fontWeight: '600' as const },
  title: { fontSize: 24, lineHeight: 32, fontWeight: '700' as const },
  display: { fontSize: 32, lineHeight: 40, fontWeight: '700' as const },
  hero: { fontSize: 36, lineHeight: 44, fontWeight: '700' as const },
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
} as const;

export const motion = {
  fast: 160,
  normal: 240,
  slow: 400,
} as const;
