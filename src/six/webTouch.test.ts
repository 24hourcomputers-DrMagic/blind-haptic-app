import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { WEB_FULLSCREEN_CSS } from './layerSize';
import {
  WEB_VIEWPORT_CONTENT,
  applyWebViewport,
  clientPointFromEvent,
  quadrantFromClientPoint,
  quadrantFromInput,
  shouldIgnoreDuplicateTouchStart,
  usesDirectTouch,
} from './webTouch';

describe('web touch policy', () => {
  it('always uses direct touch on web, even if a screen-reader API reports true', () => {
    expect(usesDirectTouch('web', true)).toBe(true);
    expect(usesDirectTouch('web', false)).toBe(true);
    expect(usesDirectTouch('ios', true)).toBe(false);
    expect(usesDirectTouch('android', true)).toBe(false);
    expect(usesDirectTouch('ios', false)).toBe(true);
    expect(usesDirectTouch('android', false)).toBe(true);
  });

  it('locks the viewport so Android Chrome cannot steal taps for zoom', () => {
    expect(WEB_VIEWPORT_CONTENT).toContain('width=device-width');
    expect(WEB_VIEWPORT_CONTENT).toContain('initial-scale=1');
    expect(WEB_VIEWPORT_CONTENT).toContain('maximum-scale=1');
    expect(WEB_VIEWPORT_CONTENT).toContain('user-scalable=no');
    expect(WEB_VIEWPORT_CONTENT).toContain('viewport-fit=cover');
  });

  it('applies that viewport onto an existing or missing meta tag', () => {
    const created: { name?: string; content?: string } = {};
    const appended: unknown[] = [];
    const doc = {
      querySelector: () => null,
      createElement: () => ({
        setAttribute(name: string, value: string) {
          if (name === 'name') created.name = value;
          if (name === 'content') created.content = value;
        },
        getAttribute() {
          return created.content ?? null;
        },
      }),
      head: { appendChild: (n: unknown) => appended.push(n) },
    };
    applyWebViewport(doc);
    expect(created.name).toBe('viewport');
    expect(created.content).toBe(WEB_VIEWPORT_CONTENT);
    expect(appended).toHaveLength(1);

    const current = { content: 'width=device-width, initial-scale=1, shrink-to-fit=no' };
    applyWebViewport({
      querySelector: () => ({
        getAttribute: () => current.content,
        setAttribute: (_n: string, value: string) => {
          current.content = value;
        },
      }),
      createElement: () => {
        throw new Error('should reuse existing meta');
      },
    });
    expect(current.content).toBe(WEB_VIEWPORT_CONTENT);
  });

  it('sets touch-action: none on the full-screen CSS so pan/zoom cannot cancel taps', () => {
    expect(WEB_FULLSCREEN_CSS).toMatch(/touch-action:\s*none/);
    expect(WEB_FULLSCREEN_CSS).toMatch(/user-select:\s*none/);
    expect(WEB_FULLSCREEN_CSS).toMatch(/-webkit-touch-callout:\s*none/);
  });

  it('ships the same viewport and touch-action in the Expo HTML template', () => {
    const html = readFileSync(resolve(__dirname, '../../public/index.html'), 'utf8');
    expect(html).toContain(`content="${WEB_VIEWPORT_CONTENT}"`);
    expect(html).toMatch(/touch-action:\s*none/);
    expect(html).toMatch(/user-scalable=no/);
  });
});

describe('pointer and touch hit mapping', () => {
  const rect = { left: 0, top: 0, width: 300, height: 200 };

  it('maps a pointer/mouse client point onto a quadrant', () => {
    expect(quadrantFromClientPoint(10, 10, rect)).toBe(1);
    expect(quadrantFromClientPoint(150, 10, rect)).toBe(2);
    expect(quadrantFromClientPoint(290, 10, rect)).toBe(3);
    expect(quadrantFromClientPoint(10, 150, rect)).toBe(4);
    expect(quadrantFromClientPoint(150, 150, rect)).toBe(5);
    expect(quadrantFromClientPoint(290, 190, rect)).toBe(6);
  });

  it('reads coordinates from pointer and touch event shapes', () => {
    expect(clientPointFromEvent({ clientX: 20, clientY: 30 })).toEqual({ x: 20, y: 30 });
    expect(
      clientPointFromEvent({
        changedTouches: [{ clientX: 80, clientY: 90 }],
      }),
    ).toEqual({ x: 80, y: 90 });
    expect(
      quadrantFromInput({ clientX: 10, clientY: 10 }, rect, { width: 300, height: 200 }),
    ).toBe(1);
    expect(
      quadrantFromInput(
        { nativeEvent: { locationX: 290, locationY: 190 } },
        null,
        { width: 300, height: 200 },
      ),
    ).toBe(6);
  });

  it('fires the handler path for pointerdown and for touchstart when PointerEvent is absent', () => {
    expect(shouldIgnoreDuplicateTouchStart('pointerdown', true)).toBe(false);
    expect(shouldIgnoreDuplicateTouchStart('touchstart', true)).toBe(true);
    expect(shouldIgnoreDuplicateTouchStart('touchstart', false)).toBe(false);
    expect(shouldIgnoreDuplicateTouchStart('mousedown', true)).toBe(false);
  });
});
