/**
 * Pure app state machine. Home, Back, and Help are handled first and
 * never depend on a valid screen. Camera, lessons, navigation, reading,
 * and SOS are reducers on top of that.
 */
import { startLesson, type LessonState } from '../six/lesson';
import { startSosState, type SosState, reduceSos, type SosEvent } from '../six/sos';
import {
  BUTTON_BY_ID,
  CAMERA_MODES,
  CAMERA_OPEN_GRACE_MS,
  SOS_HOLD_MS,
  type ButtonId,
  type CameraMode,
} from '../panel/buttons';
import { buildInstructionsGuide } from '../guide/instructions';
import { spokenError } from '../platform/errors';
import {
  commitStageTaps,
  onButtonTap,
  onStageTap,
  shouldIgnoreCameraClose,
  startGestureState,
  type GestureState,
  type StageCommit,
} from '../gesture/taps';

export type ScreenName =
  | 'home'
  | 'lesson'
  | 'camera'
  | 'camera-list'
  | 'navigate-ask'
  | 'navigate-confirm'
  | 'navigate-guide'
  | 'read'
  | 'read-options'
  | 'sos'
  | 'corrupted';

export type NavigateState = {
  destination: string;
  draft: string;
  confirmed: boolean;
};

export type ReadState = {
  text: string;
  rate: number;
};

export type AppState = {
  screen: ScreenName;
  panelOpen: boolean;
  lessonTrack: 'letters' | 'numbers' | 'phrases' | null;
  cameraMode: CameraMode | null;
  cameraOpenedAt: number;
  guiding: boolean;
  gesture: GestureState;
  lesson: LessonState;
  sos: SosState;
  navigate: NavigateState;
  read: ReadState;
  speakingHelp: boolean;
  caption: string;
};

export type Effect =
  | { type: 'speak'; text: string; interrupt: boolean; urgent?: boolean }
  | { type: 'vibrate'; pattern: 'tap' | 'urgent' | 'close' }
  | { type: 'stop-speech' }
  | { type: 'start-camera'; mode: CameraMode }
  | { type: 'stop-camera' }
  | { type: 'stop-detection' }
  | { type: 'take-photo' }
  | { type: 'toggle-record' }
  | { type: 'ask-destination' }
  | { type: 'start-ocr' }
  | { type: 'start-route'; destination: string }
  | { type: 'stop-route' };

export type AppEvent =
  | { type: 'press'; id: ButtonId; now: number }
  | { type: 'menu'; now: number }
  | { type: 'stage-tap'; now: number }
  | { type: 'stage-commit'; now: number }
  | { type: 'hold-start'; id: ButtonId; now: number }
  | { type: 'hold-tick'; id: ButtonId; now: number }
  | { type: 'hold-end'; now: number }
  | { type: 'destination-heard'; text: string }
  | { type: 'destination-typed'; text: string }
  | { type: 'confirm-destination' }
  | { type: 'cancel-destination' }
  | { type: 'ocr-result'; text: string | null }
  | { type: 'error'; id: Parameters<typeof spokenError>[0] }
  | { type: 'sos'; event: SosEvent }
  | { type: 'corrupt' };

export function startAppState(): AppState {
  return {
    screen: 'home',
    panelOpen: true,
    lessonTrack: null,
    cameraMode: null,
    cameraOpenedAt: 0,
    guiding: false,
    gesture: startGestureState(),
    lesson: startLesson(),
    sos: startSosState(),
    navigate: { destination: '', draft: '', confirmed: false },
    read: { text: '', rate: 0.95 },
    speakingHelp: false,
    caption: '',
  };
}

function speak(text: string, interrupt = true, urgent = false): Effect {
  return { type: 'speak', text, interrupt, urgent };
}

function goHome(state: AppState, spoken = 'Home. Returning to the start screen.'): { state: AppState; effects: Effect[] } {
  const next: AppState = {
    ...startAppState(),
    panelOpen: true,
    lesson: state.lesson,
    sos: startSosState(),
    gesture: startGestureState(),
    caption: spoken,
  };
  const effects: Effect[] = [
    { type: 'stop-speech' },
    { type: 'stop-camera' },
    { type: 'stop-detection' },
    { type: 'stop-route' },
    { type: 'vibrate', pattern: 'tap' },
    speak(spoken),
  ];
  return { state: next, effects };
}

function closeCamera(state: AppState): { state: AppState; effects: Effect[] } {
  const spoken = 'Camera closed.';
  const next: AppState = {
    ...state,
    screen: 'home',
    cameraMode: null,
    cameraOpenedAt: 0,
    speakingHelp: false,
    panelOpen: true,
    caption: spoken,
    gesture: startGestureState(),
  };
  return {
    state: next,
    effects: [
      { type: 'stop-detection' },
      { type: 'stop-camera' },
      { type: 'vibrate', pattern: 'close' },
      speak(spoken),
    ],
  };
}

function openCamera(state: AppState, mode: CameraMode, now: number): { state: AppState; effects: Effect[] } {
  const name = CAMERA_MODES.find((item) => item.id === mode)?.name ?? 'Camera';
  const spoken = `${name}. Camera on. Tap anywhere outside the buttons to close it and hear Camera closed.`;
  return {
    state: {
      ...state,
      screen: 'camera',
      cameraMode: mode,
      cameraOpenedAt: now,
      speakingHelp: false,
      caption: spoken,
      panelOpen: true,
    },
    effects: [
      { type: 'start-camera', mode },
      { type: 'vibrate', pattern: 'tap' },
      speak(spoken),
    ],
  };
}

function whereAmI(state: AppState): string {
  if (state.screen === 'camera' && state.cameraMode) {
    const name = CAMERA_MODES.find((item) => item.id === state.cameraMode)?.name ?? 'camera';
    return `You are in ${name}. Tap anywhere outside the buttons to close the camera and hear Camera closed. Or press Home.`;
  }
  if (state.screen === 'navigate-ask') return 'I am waiting for a destination. Say it, or type it in the large text box, then confirm.';
  if (state.screen === 'navigate-confirm') return `I heard ${state.navigate.draft}. Press again to confirm, or cancel.`;
  if (state.screen === 'navigate-guide') return `I am guiding you to ${state.navigate.destination}. Press Home to stop.`;
  if (state.screen === 'read') return state.read.text ? 'I am ready to read. Press Read this for me again for options.' : 'Point the camera at text and press Read this for me again.';
  if (state.screen === 'read-options') return 'Read options: read again, slower, spell it out, or stop.';
  if (state.screen === 'sos') return 'SOS is active. Use the buttons to call 911, call your contact, share your location, or cancel.';
  if (state.screen === 'lesson' && state.lessonTrack) return `You are in the ${state.lessonTrack} lesson. Press Home to go back to the start screen.`;
  if (state.screen === 'camera-list') return 'Camera modes. Press Camera again to move through the list, or press a mode after I say it.';
  if (state.screen === 'corrupted') return 'Something went wrong with the screen state. Press Home. Home always works.';
  return 'You are on the start screen. The menu is a column of large buttons. Press Help to hear how to use the app.';
}

function handleHelp(state: AppState): { state: AppState; effects: Effect[] } {
  const guide = buildInstructionsGuide();
  if (state.speakingHelp) {
    return {
      state: { ...state, speakingHelp: false, caption: 'Guide stopped.' },
      effects: [{ type: 'stop-speech' }, { type: 'vibrate', pattern: 'tap' }, speak('Guide stopped.')],
    };
  }
  return {
    state: { ...state, speakingHelp: true, caption: guide },
    effects: [{ type: 'stop-speech' }, { type: 'vibrate', pattern: 'tap' }, speak(guide)],
  };
}

function handleBack(state: AppState, now: number): { state: AppState; effects: Effect[] } {
  if (state.screen === 'home') {
    return {
      state: { ...state, caption: 'Back. You are already on the start screen.', speakingHelp: false },
      effects: [{ type: 'vibrate', pattern: 'tap' }, speak('Back. You are already on the start screen.')],
    };
  }
  if (state.screen === 'camera' || state.screen === 'camera-list' || state.screen === 'read' || state.screen === 'read-options') {
    return closeCamera(state);
  }
  if (state.screen.startsWith('navigate')) {
    return {
      state: {
        ...state,
        screen: 'home',
        guiding: false,
        speakingHelp: false,
        caption: 'Back. Navigation cancelled.',
        navigate: { destination: '', draft: '', confirmed: false },
      },
      effects: [{ type: 'stop-route' }, { type: 'vibrate', pattern: 'tap' }, speak('Back. Navigation cancelled.')],
    };
  }
  if (state.screen === 'sos') {
    const reduced = reduceSos(state.sos, { type: 'cancel' });
    return {
      state: { ...state, screen: 'home', sos: reduced.state, speakingHelp: false, caption: 'SOS cancelled.' },
      effects: reduced.effects.map((effect) =>
        effect.type === 'speak' ? speak(effect.text, true, effect.urgent) : { type: 'vibrate' as const, pattern: 'tap' as const },
      ).concat([{ type: 'vibrate', pattern: 'tap' }, speak('Back. SOS cancelled.')]),
    };
  }
  return {
    state: { ...state, screen: 'home', lessonTrack: null, speakingHelp: false, caption: 'Back. Start screen.' },
    effects: [{ type: 'vibrate', pattern: 'tap' }, speak('Back. Start screen.')],
  };
}

function secondPressAction(state: AppState, id: ButtonId, now: number): { state: AppState; effects: Effect[] } {
  switch (id) {
    case 'home':
      return goHome(state);
    case 'back':
      return handleBack(state, now);
    case 'help':
      return handleHelp(state);
    case 'letters':
    case 'numbers':
    case 'phrases':
      return {
        state: {
          ...state,
          screen: 'lesson',
          lessonTrack: id,
          speakingHelp: false,
          caption: `Starting ${id}.`,
        },
        effects: [{ type: 'vibrate', pattern: 'tap' }, speak(`Starting ${id}.`)],
      };
    case 'camera':
      return {
        state: { ...state, screen: 'camera-list', speakingHelp: false, caption: cameraListSpeech() },
        effects: [{ type: 'vibrate', pattern: 'tap' }, speak(cameraListSpeech())],
      };
    case 'navigate':
      return {
        state: {
          ...state,
          screen: 'navigate-ask',
          speakingHelp: false,
          caption: 'Where do you want to go? You can say it, or type it in the large text box.',
        },
        effects: [
          { type: 'vibrate', pattern: 'tap' },
          { type: 'ask-destination' },
          speak('Where do you want to go? You can say it, or type it in the large text box.'),
        ],
      };
    case 'read':
      if (state.screen === 'read' && state.read.text) {
        return {
          state: { ...state, screen: 'read-options', speakingHelp: false, caption: 'Read again, slower, spell it out, or stop.' },
          effects: [{ type: 'vibrate', pattern: 'tap' }, speak('Read again, slower, spell it out, or stop.')],
        };
      }
      return {
        state: { ...state, screen: 'read', cameraMode: 'describe', cameraOpenedAt: now, speakingHelp: false, caption: 'Reading.' },
        effects: [
          { type: 'start-camera', mode: 'describe' },
          { type: 'start-ocr' },
          { type: 'vibrate', pattern: 'tap' },
          speak('Reading.'),
        ],
      };
    case 'sos':
      return {
        state: { ...state, caption: BUTTON_BY_ID.sos.firstPress, speakingHelp: false },
        effects: [{ type: 'vibrate', pattern: 'urgent' }, speak(BUTTON_BY_ID.sos.firstPress, true, true)],
      };
  }
}

function cameraListSpeech(): string {
  const names = CAMERA_MODES.map((mode) => mode.name).join(', ');
  return `Camera modes. ${names}. Press Camera again to start descriptive view, or wait and I will start it.`;
}

function firstPressOnly(state: AppState, id: ButtonId): { state: AppState; effects: Effect[] } {
  const def = BUTTON_BY_ID[id];
  const extra = def.secondPress ? ` ${def.secondPress}` : '';
  const text = `${def.firstPress}${extra}`;
  return {
    state: { ...state, caption: text, speakingHelp: false },
    effects: [{ type: 'vibrate', pattern: def.vibrate }, speak(text, true, def.vibrate === 'urgent')],
  };
}

function handlePress(state: AppState, id: ButtonId, now: number): { state: AppState; effects: Effect[] } {
  // Persistent buttons bypass the screen machine.
  if (id === 'home') {
    const gesture = onButtonTap(state.gesture, id, now);
    return withGesture(goHome(state), gesture.state);
  }
  if (id === 'help') {
    const gesture = onButtonTap(state.gesture, id, now);
    return withGesture(handleHelp(state), gesture.state);
  }
  if (id === 'back') {
    const gesture = onButtonTap(state.gesture, id, now);
    return withGesture(handleBack(state, now), gesture.state);
  }

  const gesture = onButtonTap(state.gesture, id, now);
  if (id === 'camera' && gesture.activate && state.screen === 'camera-list') {
    return withGesture(openCamera(state, 'describe', now), gesture.state);
  }
  if (gesture.activate) {
    return withGesture(secondPressAction(state, id, now), gesture.state);
  }
  // Home-style immediate actions already handled. First press announces.
  return withGesture(firstPressOnly(state, id), gesture.state);
}

function withGesture(
  result: { state: AppState; effects: Effect[] },
  gesture: GestureState,
): { state: AppState; effects: Effect[] } {
  return { state: { ...result.state, gesture }, effects: result.effects };
}

function handleStageCommit(state: AppState, commit: StageCommit, now: number): { state: AppState; effects: Effect[] } {
  if (commit.kind === 'none') return { state, effects: [] };
  if (commit.kind === 'photo') {
    return {
      state: { ...state, caption: 'Taking a picture.' },
      effects: [{ type: 'take-photo' }, { type: 'vibrate', pattern: 'tap' }, speak('Taking a picture.')],
    };
  }
  if (commit.kind === 'record') {
    return {
      state: { ...state, caption: 'Recording.' },
      effects: [{ type: 'toggle-record' }, { type: 'vibrate', pattern: 'tap' }, speak('Recording.')],
    };
  }
  // single
  if (state.cameraMode || state.screen === 'camera' || state.screen === 'read' || state.screen === 'read-options') {
    if (shouldIgnoreCameraClose(state.cameraOpenedAt, now, CAMERA_OPEN_GRACE_MS)) {
      return { state, effects: [] };
    }
    return closeCamera(state);
  }
  const hint = whereAmI(state);
  return {
    state: { ...state, caption: hint },
    effects: [{ type: 'vibrate', pattern: 'tap' }, speak(hint)],
  };
}

export function reduceApp(state: AppState, event: AppEvent): { state: AppState; effects: Effect[] } {
  switch (event.type) {
    case 'corrupt':
      return {
        state: { ...state, screen: 'corrupted', caption: 'Something went wrong. Press Home. Home always works.' },
        effects: [speak('Something went wrong. Press Home. Home always works.')],
      };
    case 'press':
      return handlePress(state, event.id, event.now);
    case 'menu': {
      const open = !state.panelOpen;
      const text = open ? 'Menu open.' : 'Menu closed.';
      return {
        state: { ...state, panelOpen: open, caption: text, speakingHelp: false },
        effects: [{ type: 'vibrate', pattern: 'tap' }, speak(text)],
      };
    }
    case 'stage-tap': {
      const update = onStageTap(state.gesture, event.now);
      return { state: { ...state, gesture: update.state }, effects: [] };
    }
    case 'stage-commit': {
      const committed = commitStageTaps(state.gesture, event.now);
      return handleStageCommit({ ...state, gesture: committed.state }, committed.commit, event.now);
    }
    case 'hold-tick': {
      if (event.id !== 'sos') return { state, effects: [] };
      if (event.now - (state.gesture.lastAt || event.now) >= SOS_HOLD_MS && state.screen !== 'sos') {
        const started = reduceSos(state.sos, { type: 'hold-start', now: event.now - SOS_HOLD_MS });
        const ticked = reduceSos(started.state, { type: 'hold-tick', now: event.now });
        const effects: Effect[] = ticked.effects
          .filter((item) => item.type === 'speak')
          .map((item) => speak(item.text, true, item.urgent));
        return {
          state: { ...state, screen: 'sos', sos: ticked.state, caption: 'SOS is active.', speakingHelp: false },
          effects: [{ type: 'vibrate', pattern: 'urgent' }, ...effects],
        };
      }
      return { state, effects: [] };
    }
    case 'hold-start':
    case 'hold-end':
      return { state, effects: [] };
    case 'destination-heard':
    case 'destination-typed': {
      const draft = (event.text || '').trim();
      if (!draft) {
        return { state, effects: [speak('I did not catch a destination. Please say it or type it again.')] };
      }
      const text = `I heard ${draft}. Press Confirm if that is right, or cancel to try again.`;
      return {
        state: {
          ...state,
          screen: 'navigate-confirm',
          navigate: { ...state.navigate, draft },
          caption: text,
        },
        effects: [speak(text)],
      };
    }
    case 'confirm-destination': {
      const destination = state.navigate.draft.trim();
      if (!destination) {
        return { state, effects: [speak('There is no destination to confirm. Please set one first.')] };
      }
      const text = `Guiding you to ${destination}.`;
      return {
        state: {
          ...state,
          screen: 'navigate-guide',
          guiding: true,
          navigate: { destination, draft: destination, confirmed: true },
          caption: text,
        },
        effects: [{ type: 'start-route', destination }, speak(text)],
      };
    }
    case 'cancel-destination':
      return {
        state: {
          ...state,
          screen: 'home',
          guiding: false,
          navigate: { destination: '', draft: '', confirmed: false },
          caption: 'Destination cancelled.',
        },
        effects: [{ type: 'stop-route' }, speak('Destination cancelled.')],
      };
    case 'ocr-result': {
      if (!event.text) {
        return {
          state: { ...state, screen: 'read', caption: spokenError('ocrNoText') },
          effects: [speak(spokenError('ocrNoText'))],
        };
      }
      return {
        state: { ...state, screen: 'read', read: { ...state.read, text: event.text }, caption: event.text },
        effects: [speak(event.text)],
      };
    }
    case 'error':
      return {
        state: { ...state, caption: spokenError(event.id) },
        effects: [speak(spokenError(event.id))],
      };
    case 'sos': {
      const reduced = reduceSos(state.sos, event.event);
      const effects: Effect[] = reduced.effects
        .filter((item) => item.type === 'speak')
        .map((item) => speak(item.text, true, item.urgent));
      const screen = reduced.state.step === 'idle' ? 'home' : 'sos';
      return { state: { ...state, sos: reduced.state, screen }, effects };
    }
  }
}

export function cameraIsActive(state: AppState): boolean {
  return Boolean(state.cameraMode) || state.screen === 'camera' || state.screen === 'read' || state.screen === 'read-options';
}

export function allScreenNames(): ScreenName[] {
  return [
    'home',
    'lesson',
    'camera',
    'camera-list',
    'navigate-ask',
    'navigate-confirm',
    'navigate-guide',
    'read',
    'read-options',
    'sos',
    'corrupted',
  ];
}
