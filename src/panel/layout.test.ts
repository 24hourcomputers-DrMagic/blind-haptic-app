import { describe, expect, it } from 'vitest';

import { touchMin } from '../theme';
import { PANEL_BUTTONS, PERSISTENT_BUTTONS } from './buttons';
import { hitTest, layoutFor, minTargetSize } from './layout';

const SIZES = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 412, height: 839 },
  { width: 768, height: 1024 },
];

describe('full-window panel layout', () => {
  it('covers every pixel and keeps targets above 48dp (actually touchMin) on common sizes', () => {
    for (const size of SIZES) {
      for (const open of [true, false]) {
        const layout = layoutFor(size.width, size.height, open);
        expect(minTargetSize(layout)).toBeGreaterThanOrEqual(touchMin);
        expect(layout.persistent).toHaveLength(PERSISTENT_BUTTONS.length);
        expect(layout.panelButtons).toHaveLength(open ? PANEL_BUTTONS.length : 0);
        // Corners and midpoints belong to something.
        const probes = [
          [0, 0],
          [size.width - 1, 0],
          [0, size.height - 1],
          [size.width - 1, size.height - 1],
          [size.width / 2, size.height / 2],
        ];
        for (const [x, y] of probes) {
          expect(hitTest(layout, x, y).area).toMatch(/button|menu|stage/);
        }
      }
    }
  });

  it('keeps Home, Back, and Help in the top bar even when the panel is closed', () => {
    const closed = layoutFor(390, 844, false);
    expect(hitTest(closed, 40, 30).area).toBe('button');
    expect(hitTest(closed, 40, 30)).toMatchObject({ id: 'home' });
    expect(hitTest(closed, 200, 30)).toMatchObject({ id: 'back' });
    expect(hitTest(closed, 350, 30)).toMatchObject({ id: 'help' });
    expect(hitTest(closed, 20, 400).area).toBe('menu');
    expect(hitTest(closed, 300, 500).area).toBe('stage');
  });

  it('places panel buttons only when the menu is open, with no gaps in the column', () => {
    const open = layoutFor(390, 844, true);
    expect(open.panelButtons.map((b) => b.id)).toEqual(PANEL_BUTTONS.map((b) => b.id));
    const ys = open.panelButtons.map((b) => b.rect.y);
    for (let i = 1; i < ys.length; i += 1) {
      expect(ys[i]).toBeCloseTo(open.panelButtons[i - 1].rect.y + open.panelButtons[i - 1].rect.height, 5);
    }
  });
});
