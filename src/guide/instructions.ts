import {
  BUTTONS,
  CAMERA_MODES,
  PANEL_BUTTONS,
  PERSISTENT_BUTTONS,
  type ButtonDef,
} from '../panel/buttons';

/** Short clauses used as pauses by speech engines when they see punctuation. */
const PANEL_HOW =
  'The buttons are in a column along the side. Press the Menu tab to open or close that list. Home, Back, and Help stay at the top, even when the list is closed.';

const GESTURES =
  'Camera on: tap anywhere outside the buttons to close it and hear Camera closed. Three quick taps take a picture. Four quick taps start or stop a recording.';

const LOST =
  'If you feel lost, press Home. Home always works, and it takes you back to the start screen.';

const RATE =
  'That is the guide. Press Help again to hear it again, or to stop.';

export function buttonGuideLines(buttons: ButtonDef[] = BUTTONS): string[] {
  return buttons.map((button) => button.guideLine);
}

/**
 * Build the spoken Help guide from the live button definitions.
 * Tests assert that every button name and list item appears here.
 */
export function buildInstructionsGuide(buttons: ButtonDef[] = BUTTONS): string {
  const persistent = buttons.filter((button) => button.kind === 'persistent');
  const panel = buttons.filter((button) => button.kind === 'panel');
  const names = buttons.map((button) => button.name).join(', ');
  const details = buttons.map((button) => {
    const list =
      button.listItems.length > 0
        ? ` Second-press list: ${button.listItems.join(', ')}.`
        : '';
    return `${button.name}. ${button.guideLine}${list}`;
  });
  return [
    'Help. Here is how to use the app.',
    PANEL_HOW,
    `The top-level buttons are: ${names}.`,
    ...details,
    GESTURES,
    LOST,
    RATE,
  ].join(' ');
}

export function guideKeywords(buttons: ButtonDef[] = BUTTONS): string[] {
  const keywords = new Set<string>();
  for (const button of buttons) {
    keywords.add(button.name);
    for (const item of button.listItems) keywords.add(item);
  }
  for (const mode of CAMERA_MODES) keywords.add(mode.name);
  keywords.add('Menu');
  keywords.add('open');
  keywords.add('close');
  keywords.add('Home always works');
  keywords.add('Camera closed');
  keywords.add('outside the buttons');
  keywords.add('second-press');
  keywords.add('Three quick taps');
  keywords.add('Four quick taps');
  return [...keywords];
}

export const DEFAULT_GUIDE = buildInstructionsGuide();

export { PANEL_HOW, GESTURES, LOST, PERSISTENT_BUTTONS, PANEL_BUTTONS };
