import { describe, expect, it } from 'vitest';

import { BUTTONS, CAMERA_MODES, CAMERA_OPEN_GRACE_MS, MULTI_TAP_MS, type CameraMode } from '../panel/buttons';
import { buildInstructionsGuide } from '../guide/instructions';
import { spokenError } from '../platform/errors';
import {
  allScreenNames,
  cameraIsActive,
  reduceApp,
  startAppState,
  type AppState,
  type ScreenName,
} from './machine';

function at(screen: ScreenName, extras: Partial<AppState> = {}): AppState {
  const state = startAppState();
  const cameraOn = screen === 'camera' || screen === 'read' || screen === 'read-options';
  return {
    ...state,
    screen,
    lessonTrack: screen === 'lesson' ? 'letters' : null,
    cameraMode: cameraOn ? 'describe' : screen === 'camera' ? 'describe' : null,
    cameraOpenedAt: cameraOn || screen === 'camera' ? 1 : 0,
    guiding: screen === 'navigate-guide',
    speakingHelp: false,
    ...extras,
  };
}

function spoken(effects: { type: string; text?: string }[]): string[] {
  return effects.filter((e) => e.type === 'speak').map((e) => e.text ?? '');
}

describe('Home, Help, and Back bypass the screen machine', () => {
  it('handles Help from every screen, including SOS, camera, lists, and a corrupted state', () => {
    const guide = buildInstructionsGuide();
    for (const screen of allScreenNames()) {
      const first = reduceApp(at(screen, { cameraMode: screen === 'camera' ? 'lights' : screen === 'read' || screen === 'read-options' ? 'describe' : null }), {
        type: 'press',
        id: 'help',
        now: 5000,
      });
      expect(first.state.speakingHelp, `help should start on ${screen}`).toBe(true);
      expect(spoken(first.effects).join(' ')).toBe(guide);
      expect(first.effects.some((e) => e.type === 'vibrate')).toBe(true);
      // Second press stops.
      const second = reduceApp(first.state, { type: 'press', id: 'help', now: 5300 });
      expect(second.state.speakingHelp).toBe(false);
      expect(spoken(second.effects).join(' ')).toContain('Guide stopped');
    }
  });

  it('sends Home to the start screen from every state, including corrupted, and stops camera/route', () => {
    for (const screen of allScreenNames()) {
      const result = reduceApp(at(screen, { panelOpen: false, cameraMode: 'obstacles', cameraOpenedAt: 10 }), {
        type: 'press',
        id: 'home',
        now: 8000,
      });
      expect(result.state.screen).toBe('home');
      expect(result.state.panelOpen).toBe(true);
      expect(result.state.cameraMode).toBeNull();
      expect(result.effects.some((e) => e.type === 'stop-camera')).toBe(true);
      expect(result.effects.some((e) => e.type === 'stop-route')).toBe(true);
      expect(spoken(result.effects).join(' ').toLowerCase()).toContain('home');
    }
  });

  it('lets Back work from nested screens and from home without crashing', () => {
    const fromCamera = reduceApp(at('camera', { cameraMode: 'person' }), { type: 'press', id: 'back', now: 2000 });
    expect(fromCamera.state.screen).toBe('home');
    expect(fromCamera.effects.some((e) => e.type === 'stop-camera')).toBe(true);
    const fromHome = reduceApp(at('home'), { type: 'press', id: 'back', now: 2000 });
    expect(fromHome.state.screen).toBe('home');
    expect(spoken(fromHome.effects).join(' ')).toMatch(/already on the start screen/i);
  });
});

describe('camera close on an outside tap', () => {
  const modes: CameraMode[] = CAMERA_MODES.map((m) => m.id);

  it('closes every camera mode with Camera closed, vibration, and stopped streams, and returns home', () => {
    for (const mode of modes) {
      const opened = reduceApp(startAppState(), { type: 'press', id: 'camera', now: 1000 });
      const listed = reduceApp(opened.state, { type: 'press', id: 'camera', now: 1400 });
      // After second press we are in camera-list; a further second press on camera opens describe.
      // Force the mode under test:
      const active: AppState = {
        ...listed.state,
        screen: 'camera',
        cameraMode: mode,
        cameraOpenedAt: 100,
        gesture: { lastKind: null, lastId: null, lastAt: 0, stageCount: 0, stageStartedAt: 0 },
      };
      const tap = reduceApp(active, { type: 'stage-tap', now: 5000 });
      const close = reduceApp(tap.state, { type: 'stage-commit', now: 5000 + 520 });
      expect(spoken(close.effects), mode).toContain('Camera closed.');
      expect(close.effects.some((e) => e.type === 'stop-camera'), mode).toBe(true);
      expect(close.effects.some((e) => e.type === 'stop-detection'), mode).toBe(true);
      expect(close.effects.some((e) => e.type === 'vibrate' && 'pattern' in e && e.pattern === 'close'), mode).toBe(true);
      expect(close.state.screen, mode).toBe('home');
      expect(close.state.cameraMode, mode).toBeNull();
      expect(close.state.panelOpen, mode).toBe(true);
      expect(cameraIsActive(close.state), mode).toBe(false);
    }
  });

  it('also closes the Read camera the same way', () => {
    const active = at('read', { cameraMode: 'describe', cameraOpenedAt: 10, read: { text: 'EXIT', rate: 0.95 } });
    const tap = reduceApp(active, { type: 'stage-tap', now: 4000 });
    const close = reduceApp(tap.state, { type: 'stage-commit', now: 4000 + 520 });
    expect(spoken(close.effects)).toContain('Camera closed.');
    expect(close.state.screen).toBe('home');
  });

  it('does not close the camera when a panel or persistent button is pressed', () => {
    const active = at('camera', { cameraMode: 'lights', cameraOpenedAt: 10 });
    for (const button of BUTTONS) {
      if (button.id === 'home' || button.id === 'back') continue; // these do leave the camera on purpose
      const result = reduceApp(active, { type: 'press', id: button.id, now: 9000 });
      expect(result.effects.some((e) => e.type === 'stop-camera'), button.id).toBe(false);
      expect(result.state.cameraMode, button.id).toBe('lights');
    }
    const help = reduceApp(active, { type: 'press', id: 'help', now: 9100 });
    expect(help.state.cameraMode).toBe('lights');
    expect(help.effects.some((e) => e.type === 'stop-camera')).toBe(false);
  });

  it('does not close the camera on the same tap that opened it', () => {
    const opened = openDescribe();
    const tap = reduceApp(opened, { type: 'stage-tap', now: opened.cameraOpenedAt + 10 });
    const commit = reduceApp(tap.state, { type: 'stage-commit', now: opened.cameraOpenedAt + 10 + 520 });
    // still within grace relative to openedAt
    expect(opened.cameraOpenedAt + 10 + 520).toBeLessThan(opened.cameraOpenedAt + CAMERA_OPEN_GRACE_MS);
    expect(commit.effects.some((e) => e.type === 'stop-camera')).toBe(false);
    expect(commit.state.screen).toBe('camera');
  });

  it('speaks a helpful hint on an outside tap when the camera is not on', () => {
    const tap = reduceApp(startAppState(), { type: 'stage-tap', now: 0 });
    const commit = reduceApp(tap.state, { type: 'stage-commit', now: MULTI_TAP_MS });
    expect(spoken(commit.effects).join(' ').toLowerCase()).toMatch(/start screen|help/i);
    expect(commit.effects.some((e) => e.type === 'stop-camera')).toBe(false);
    expect(commit.state.screen).toBe('home');
  });
});

function openDescribe(): AppState {
  const first = reduceApp(startAppState(), { type: 'press', id: 'camera', now: 1000 });
  const list = reduceApp(first.state, { type: 'press', id: 'camera', now: 1400 });
  const open = reduceApp(list.state, { type: 'press', id: 'camera', now: 1800 });
  return open.state.screen === 'camera' ? open.state : { ...list.state, screen: 'camera', cameraMode: 'describe', cameraOpenedAt: 1800 };
}

describe('first and second press', () => {
  it('announces Camera on the first press and opens the mode list on the second', () => {
    const first = reduceApp(startAppState(), { type: 'press', id: 'camera', now: 0 });
    expect(spoken(first.effects).join(' ')).toMatch(/^Camera\./);
    expect(first.state.screen).toBe('home');
    const second = reduceApp(first.state, { type: 'press', id: 'camera', now: 400 });
    expect(second.state.screen).toBe('camera-list');
    expect(spoken(second.effects).join(' ')).toContain('Descriptive view');
  });

  it('starts navigation ask and read on the second press', () => {
    const nav1 = reduceApp(startAppState(), { type: 'press', id: 'navigate', now: 0 });
    const nav2 = reduceApp(nav1.state, { type: 'press', id: 'navigate', now: 400 });
    expect(nav2.state.screen).toBe('navigate-ask');
    expect(nav2.effects.some((e) => e.type === 'ask-destination')).toBe(true);
    const r1 = reduceApp(startAppState(), { type: 'press', id: 'read', now: 0 });
    const r2 = reduceApp(r1.state, { type: 'press', id: 'read', now: 400 });
    expect(r2.state.screen).toBe('read');
    expect(spoken(r2.effects)).toContain('Reading.');
    expect(r2.effects.some((e) => e.type === 'start-ocr')).toBe(true);
  });
});

describe('destination flow', () => {
  it('repeats a spoken or typed destination, confirms, and can cancel', () => {
    let state = startAppState();
    state = reduceApp(state, { type: 'press', id: 'navigate', now: 0 }).state;
    state = reduceApp(state, { type: 'press', id: 'navigate', now: 400 }).state;
    const heard = reduceApp(state, { type: 'destination-heard', text: 'the library' });
    expect(spoken(heard.effects).join(' ')).toMatch(/I heard the library/i);
    const confirmed = reduceApp(heard.state, { type: 'confirm-destination' });
    expect(confirmed.state.screen).toBe('navigate-guide');
    expect(confirmed.effects.some((e) => e.type === 'start-route')).toBe(true);
    const typed = reduceApp(state, { type: 'destination-typed', text: '  city hall  ' });
    expect(typed.state.navigate.draft).toBe('city hall');
    const cancelled = reduceApp(typed.state, { type: 'cancel-destination' });
    expect(cancelled.state.screen).toBe('home');
    expect(cancelled.state.navigate.destination).toBe('');
  });
});

describe('spoken errors stay recoverable', () => {
  it('announces each failure with a Home path and never changes Home availability', () => {
    const ids = [
      'cameraDenied',
      'cameraUnavailable',
      'cameraInUse',
      'detectorFailed',
      'ocrFailed',
      'ocrNoText',
      'geoDenied',
      'geoUnavailable',
      'speechUnavailable',
      'micDenied',
      'micUnavailable',
      'routeFailed',
      'geocodeFailed',
      'offline',
    ] as const;
    for (const id of ids) {
      const result = reduceApp(startAppState(), { type: 'error', id });
      expect(spoken(result.effects)).toEqual([spokenError(id)]);
      const home = reduceApp(result.state, { type: 'press', id: 'home', now: 50_000 });
      expect(home.state.screen).toBe('home');
    }
  });
});

describe('menu tab and lesson second press', () => {
  it('toggles the side panel open and closed', () => {
    const closed = reduceApp(startAppState(), { type: 'menu', now: 1 });
    expect(closed.state.panelOpen).toBe(false);
    expect(spoken(closed.effects)).toContain('Menu closed.');
    const opened = reduceApp(closed.state, { type: 'menu', now: 2 });
    expect(opened.state.panelOpen).toBe(true);
  });

  it('starts a letters lesson on the second press', () => {
    const first = reduceApp(startAppState(), { type: 'press', id: 'letters', now: 0 });
    const second = reduceApp(first.state, { type: 'press', id: 'letters', now: 300 });
    expect(second.state.screen).toBe('lesson');
    expect(second.state.lessonTrack).toBe('letters');
  });
});

describe('stage photo and record gestures', () => {
  it('takes a picture on three quick taps and toggles recording on four', () => {
    let state = startAppState();
    for (const now of [0, 80, 160]) state = reduceApp(state, { type: 'stage-tap', now }).state;
    const photo = reduceApp(state, { type: 'stage-commit', now: 160 + MULTI_TAP_MS });
    expect(photo.effects.some((e) => e.type === 'take-photo')).toBe(true);
    expect(spoken(photo.effects)).toContain('Taking a picture.');
    state = startAppState();
    for (const now of [0, 80, 160, 240]) state = reduceApp(state, { type: 'stage-tap', now }).state;
    const rec = reduceApp(state, { type: 'stage-commit', now: 240 + MULTI_TAP_MS });
    expect(rec.effects.some((e) => e.type === 'toggle-record')).toBe(true);
  });
});
