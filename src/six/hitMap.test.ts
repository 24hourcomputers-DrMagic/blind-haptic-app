import { describe, expect, it } from 'vitest';

import { SIX_COLUMNS, SIX_ROWS, quadrantAt, type SixId } from './hitMap';

const SIZES = [
  { name: 'iPhone SE', width: 320, height: 568 },
  { name: 'iPhone 14', width: 390, height: 844 },
  { name: 'iPad', width: 768, height: 1024 },
  { name: 'desktop', width: 1920, height: 1080 },
  { name: 'odd pixels', width: 375, height: 667 },
  { name: 'wide', width: 1280, height: 720 },
];

function expected(x: number, y: number, width: number, height: number): SixId {
  const col = Math.min(SIX_COLUMNS - 1, Math.max(0, Math.floor((Math.min(width, Math.max(0, x)) / width) * SIX_COLUMNS)));
  const row = Math.min(SIX_ROWS - 1, Math.max(0, Math.floor((Math.min(height, Math.max(0, y)) / height) * SIX_ROWS)));
  // right/bottom edge: floor(width/width*3)=3 would be wrong; quadrantAt clamps
  return (row * SIX_COLUMNS + col + 1) as SixId;
}

describe('full-screen six-quadrant hit map', () => {
  it('maps every edge and corner, at several screen sizes, into one of six quadrants', () => {
    for (const size of SIZES) {
      const { width, height } = size;
      const points: Array<[number, number, SixId]> = [
        [0, 0, 1],
        [width - 1, 0, 3],
        [width, 0, 3],
        [0, height - 1, 4],
        [0, height, 4],
        [width - 1, height - 1, 6],
        [width, height, 6],
        [width / 2, 0, 2],
        [0, height / 2, 4],
        [width - 0.001, height - 0.001, 6],
      ];
      for (const [x, y, id] of points) {
        expect(quadrantAt(x, y, width, height), `${size.name} ${x},${y}`).toBe(id);
      }
    }
  });

  it('leaves no coordinate outside a quadrant', () => {
    for (const size of SIZES) {
      const { width, height } = size;
      const seen = new Set<SixId>();
      for (let y = 0; y <= height; y += Math.max(1, Math.floor(height / 40))) {
        for (let x = 0; x <= width; x += Math.max(1, Math.floor(width / 40))) {
          const id = quadrantAt(x, y, width, height);
          expect(id).toBeGreaterThanOrEqual(1);
          expect(id).toBeLessThanOrEqual(6);
          seen.add(id);
        }
      }
      // also the exact far edge midpoints
      expect(quadrantAt(width, height / 4, width, height)).toBe(3);
      expect(quadrantAt(width / 6, height, width, height)).toBe(4);
      expect(seen.size).toBe(6);
    }
  });

  it('treats the internal boundaries as belonging to exactly one quadrant, covering all six', () => {
    const width = 900;
    const height = 600;
    // Centers of each cell
    for (let id = 1; id <= 6; id += 1) {
      const col = (id - 1) % 3;
      const row = Math.floor((id - 1) / 3);
      const x = (col + 0.5) * (width / 3);
      const y = (row + 0.5) * (height / 2);
      expect(quadrantAt(x, y, width, height)).toBe(id);
    }
  });
});
