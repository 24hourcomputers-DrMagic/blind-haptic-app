import { describe, expect, it } from 'vitest';

import {
  BUTTONS,
  BUTTON_BY_ID,
  CAMERA_MODES,
  PANEL_BUTTONS,
  PERSISTENT_BUTTONS,
  TOP_LEVEL_NAMES,
  isButtonId,
  isPersistentButton,
} from './buttons';

describe('button catalog', () => {
  it('has ten top-level buttons: three persistent and seven in the panel', () => {
    expect(BUTTONS).toHaveLength(10);
    expect(PERSISTENT_BUTTONS.map((b) => b.id)).toEqual(['home', 'back', 'help']);
    expect(PANEL_BUTTONS.map((b) => b.id)).toEqual([
      'letters',
      'numbers',
      'phrases',
      'camera',
      'navigate',
      'read',
      'sos',
    ]);
    expect(TOP_LEVEL_NAMES).toEqual([
      'Home',
      'Back',
      'Help',
      'Letters',
      'Numbers',
      'Phrases',
      'Camera',
      'Help me get somewhere',
      'Read this for me',
      'SOS',
    ]);
  });

  it('keeps Help separate from SOS', () => {
    expect(BUTTON_BY_ID.help.name).toBe('Help');
    expect(BUTTON_BY_ID.sos.name).toBe('SOS');
    expect(BUTTON_BY_ID.help.guideLine.toLowerCase()).toContain('not sos');
    expect(BUTTON_BY_ID.sos.guideLine.toLowerCase()).toContain('separate from help');
  });

  it('defines first-press speech and vibration for every button', () => {
    for (const button of BUTTONS) {
      expect(button.firstPress.length).toBeGreaterThan(3);
      expect(button.guideLine.length).toBeGreaterThan(10);
      expect(['tap', 'urgent']).toContain(button.vibrate);
    }
  });

  it('lists camera modes and read/navigate second-press options', () => {
    expect(CAMERA_MODES.map((m) => m.id)).toEqual([
      'describe',
      'person',
      'obstacles',
      'lights',
      'keys',
      'currency',
    ]);
    expect(BUTTON_BY_ID.camera.listItems).toEqual(CAMERA_MODES.map((m) => m.name));
    expect(BUTTON_BY_ID.read.listItems).toEqual(['Read again', 'Slower', 'Spell it out', 'Stop']);
    expect(BUTTON_BY_ID.navigate.listItems).toContain('Set destination');
  });

  it('treats Home and Back as immediate, and Help as persistent', () => {
    expect(BUTTON_BY_ID.home.secondPress).toBeNull();
    expect(BUTTON_BY_ID.back.secondPress).toBeNull();
    expect(isPersistentButton('help')).toBe(true);
    expect(isPersistentButton('camera')).toBe(false);
    expect(isButtonId('home')).toBe(true);
    expect(isButtonId('nope')).toBe(false);
  });

  it('mentions the camera-close gesture in the Camera guide line', () => {
    expect(BUTTON_BY_ID.camera.guideLine).toContain('tap anywhere outside the buttons to close it and hear Camera closed');
  });
});
