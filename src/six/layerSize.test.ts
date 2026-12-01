import { describe, expect, it } from 'vitest';

import { quadrantAt } from './hitMap';
import { layerSize } from './layerSize';

describe('full-window layer size', () => {
  it('uses the window when layout is shorter (the bottom-bar / 100vh bug)', () => {
    const win = { width: 390, height: 844 };
    const short = { width: 390, height: 700 };
    expect(layerSize(win, short)).toEqual(win);
    // A touch on the last pixel of the window still maps to a bottom quadrant.
    const size = layerSize(win, short);
    expect(quadrantAt(0, size.height, size.width, size.height)).toBe(4);
    expect(quadrantAt(size.width, size.height, size.width, size.height)).toBe(6);
  });

  it('does not shrink below the window on several sizes', () => {
    const sizes = [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1920, height: 1080 },
    ];
    for (const win of sizes) {
      expect(layerSize(win, { width: win.width, height: win.height - 80 })).toEqual(win);
      const size = layerSize(win, { width: win.width, height: 200 });
      expect(quadrantAt(0, 0, size.width, size.height)).toBe(1);
      expect(quadrantAt(size.width - 1, size.height - 1, size.width, size.height)).toBe(6);
    }
  });
});
