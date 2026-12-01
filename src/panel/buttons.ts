/**
 * Source of truth for the top-level button layout.
 * The spoken Help guide and layout tests are generated from this file
 * so the wording cannot drift from the real buttons.
 */
export const SECOND_PRESS_MS = 900;
export const SOS_HOLD_MS = 2000;
export const CAMERA_OPEN_GRACE_MS = 700;
export const MULTI_TAP_MS = 520;

export type ButtonId =
  | 'home'
  | 'back'
  | 'help'
  | 'letters'
  | 'numbers'
  | 'phrases'
  | 'camera'
  | 'navigate'
  | 'read'
  | 'sos';

export type ButtonKind = 'persistent' | 'panel';

export type CameraMode =
  | 'describe'
  | 'person'
  | 'obstacles'
  | 'lights'
  | 'keys'
  | 'currency';

export type ButtonDef = {
  id: ButtonId;
  kind: ButtonKind;
  /** Spoken and visible name. */
  name: string;
  /** Short on-button label. */
  label: string;
  /** First-press announcement. Action-first, short sentences. */
  firstPress: string;
  /** What a second press does, or null if the first press already acts (Home, Back). */
  secondPress: string | null;
  /** Optional hold behavior. */
  hold: string | null;
  /** One-line guide sentence included in Help. */
  guideLine: string;
  /** Names used in second-press lists (empty if none). */
  listItems: string[];
  /** Vibration pattern key. */
  vibrate: 'tap' | 'urgent';
};

export const CAMERA_MODES: { id: CameraMode; name: string; guideLine: string }[] = [
  { id: 'describe', name: 'Descriptive view', guideLine: 'Hear a simple description of light, motion, and color.' },
  { id: 'person', name: 'Find a person', guideLine: 'Listen for whether a person-sized shape is in view.' },
  { id: 'obstacles', name: 'Obstacles', guideLine: 'Hear hints about clutter or a clearer path ahead.' },
  { id: 'lights', name: 'Lights', guideLine: 'Hear whether the scene is bright or dark.' },
  { id: 'keys', name: 'Find keys', guideLine: 'Listen for a small shiny object in view. This is a hint, not a guarantee.' },
  { id: 'currency', name: 'Currency', guideLine: 'Hear a hint if a bill-shaped rectangle is in view. Confirm the amount yourself.' },
];

export const BUTTONS: ButtonDef[] = [
  {
    id: 'home',
    kind: 'persistent',
    name: 'Home',
    label: 'Home',
    firstPress: 'Home. Returning to the start screen.',
    secondPress: null,
    hold: null,
    guideLine: 'Press Home to reset to the start screen. Home always works, even if you feel lost.',
    listItems: [],
    vibrate: 'tap',
  },
  {
    id: 'back',
    kind: 'persistent',
    name: 'Back',
    label: 'Back',
    firstPress: 'Back.',
    secondPress: null,
    hold: null,
    guideLine: 'Press Back to return to the previous screen.',
    listItems: [],
    vibrate: 'tap',
  },
  {
    id: 'help',
    kind: 'persistent',
    name: 'Help',
    label: 'Help',
    firstPress: 'Help. Here is how to use the app.',
    secondPress: 'Press Help again to stop the guide, or once it finishes to hear it again.',
    hold: null,
    guideLine: 'Press Help from any screen to hear this guide. Press Help again to stop it or to hear it again. Help is not SOS.',
    listItems: [],
    vibrate: 'tap',
  },
  {
    id: 'letters',
    kind: 'panel',
    name: 'Letters',
    label: 'Letters',
    firstPress: 'Letters.',
    secondPress: 'Press Letters again to start or continue a letter lesson.',
    hold: null,
    guideLine: 'Press Letters, then press it again to start a letter lesson. During a lesson, press again for Repeat, Yes, or the next letter.',
    listItems: ['Start letters', 'Repeat', 'Yes, next', 'Next letter'],
    vibrate: 'tap',
  },
  {
    id: 'numbers',
    kind: 'panel',
    name: 'Numbers',
    label: 'Numbers',
    firstPress: 'Numbers.',
    secondPress: 'Press Numbers again to start or continue a number lesson.',
    hold: null,
    guideLine: 'Press Numbers, then press it again to start a number lesson. During a lesson, press again for Repeat, Yes, or the next number.',
    listItems: ['Start numbers', 'Repeat', 'Yes, next', 'Next number'],
    vibrate: 'tap',
  },
  {
    id: 'phrases',
    kind: 'panel',
    name: 'Phrases',
    label: 'Phrases',
    firstPress: 'Phrases.',
    secondPress: 'Press Phrases again to start or continue a phrase lesson.',
    hold: null,
    guideLine: 'Press Phrases, then press it again to start a phrase lesson. During a lesson, press again for Repeat, Yes, or the next phrase.',
    listItems: ['Start phrases', 'Repeat', 'Yes, next', 'Next phrase'],
    vibrate: 'tap',
  },
  {
    id: 'camera',
    kind: 'panel',
    name: 'Camera',
    label: 'Camera',
    firstPress: 'Camera.',
    secondPress: 'Press Camera again to hear the camera modes, then press again to choose one.',
    hold: null,
    guideLine:
      'Press Camera, then press it again for camera modes: descriptive view, find a person, obstacles, lights, find keys, and currency. Camera on: tap anywhere outside the buttons to close it and hear Camera closed. Three quick taps take a picture. Four quick taps start or stop a recording.',
    listItems: CAMERA_MODES.map((mode) => mode.name),
    vibrate: 'tap',
  },
  {
    id: 'navigate',
    kind: 'panel',
    name: 'Help me get somewhere',
    label: 'Go somewhere',
    firstPress: 'Help me get somewhere.',
    secondPress: 'Press again to set a destination. I will ask where you want to go.',
    hold: null,
    guideLine:
      'Press Help me get somewhere, then press it again to set a destination by voice or by typing. I repeat it back for you to confirm, then I guide you with walking directions and your location.',
    listItems: ['Set destination', 'Confirm', 'Cancel', 'Repeat destination'],
    vibrate: 'tap',
  },
  {
    id: 'read',
    kind: 'panel',
    name: 'Read this for me',
    label: 'Read this',
    firstPress: 'Read this for me.',
    secondPress: 'Press again to read text in front of the camera. I will say Reading.',
    hold: null,
    guideLine:
      'Press Read this for me, then press it again to read a sign, label, menu, or page. If no text is found, I say no text found. Press again for options: read again, slower, spell it out, or stop.',
    listItems: ['Read again', 'Slower', 'Spell it out', 'Stop'],
    vibrate: 'tap',
  },
  {
    id: 'sos',
    kind: 'panel',
    name: 'SOS',
    label: 'SOS',
    firstPress: 'SOS. Hold for two seconds to start SOS. This is not the Help guide.',
    secondPress: null,
    hold: 'Hold SOS for two seconds to start SOS. The same buttons become Call 911, Call my contact, Share my location, Repeat, Cancel SOS, and Help.',
    guideLine:
      'SOS is its own button, separate from Help. Hold SOS for about two seconds to start SOS. Then use the buttons to call 911, call your contact, share your location, or cancel.',
    listItems: ['Call 911', 'Call my contact', 'Share my location', 'Repeat', 'Cancel SOS', 'Help'],
    vibrate: 'urgent',
  },
];

export const BUTTON_BY_ID: Record<ButtonId, ButtonDef> = Object.fromEntries(
  BUTTONS.map((button) => [button.id, button]),
) as Record<ButtonId, ButtonDef>;

export const PERSISTENT_BUTTONS = BUTTONS.filter((button) => button.kind === 'persistent');
export const PANEL_BUTTONS = BUTTONS.filter((button) => button.kind === 'panel');

export const TOP_LEVEL_NAMES = BUTTONS.map((button) => button.name);

export function isButtonId(value: string): value is ButtonId {
  return value in BUTTON_BY_ID;
}

export function isPersistentButton(id: ButtonId): boolean {
  return BUTTON_BY_ID[id].kind === 'persistent';
}
