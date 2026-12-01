import { describe, expect, it } from 'vitest';

import { BUTTONS, CAMERA_MODES } from '../panel/buttons';
import { buildInstructionsGuide, guideKeywords } from './instructions';

describe('spoken Help guide', () => {
  const guide = buildInstructionsGuide();

  it('covers panel open/close, Home reset, and every top-level button name', () => {
    expect(guide).toMatch(/Menu tab to open or close/i);
    expect(guide).toContain('Home always works');
    expect(guide).toContain('press Home');
    for (const button of BUTTONS) {
      expect(guide).toContain(button.name);
      expect(guide).toContain(button.guideLine);
    }
  });

  it('covers second-press lists from the live button definitions', () => {
    for (const button of BUTTONS) {
      for (const item of button.listItems) {
        expect(guide).toContain(item);
      }
    }
    for (const mode of CAMERA_MODES) {
      expect(guide).toContain(mode.name);
    }
  });

  it('includes the camera-close and multi-tap gestures in action-first wording', () => {
    expect(guide).toContain('tap anywhere outside the buttons to close it and hear Camera closed');
    expect(guide).toContain('Three quick taps take a picture');
    expect(guide).toContain('Four quick taps start or stop a recording');
  });

  it('exposes keywords generated from the actual button catalog so the guide cannot drift', () => {
    const keywords = guideKeywords();
    const lower = guide.toLowerCase();
    for (const word of keywords) {
      expect(lower).toContain(word.toLowerCase());
    }
    expect(keywords).toContain('Home always works');
    expect(keywords).toContain('Camera closed');
  });

  it('stays short enough to be useful (under 2000 characters of guide body is a soft target, but must stay under 4000)', () => {
    expect(guide.length).toBeGreaterThan(400);
    expect(guide.length).toBeLessThan(4000);
  });
});
