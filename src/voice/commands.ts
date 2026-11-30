/**
 * Shared spoken/typed command grammar.
 * Used by speech recognition and by the typed-command fallback.
 */

import type { LocationIntervalId } from '../location/intervals';
import { parseLocationIntervalCommand } from '../location/intervals';

export type VoiceCommand =
  | { type: 'yes' }
  | { type: 'no' }
  | { type: 'next' }
  | { type: 'skip' }
  | { type: 'repeat' }
  | { type: 'hint' }
  | { type: 'back' }
  | { type: 'home' }
  | { type: 'help' }
  | { type: 'menu' }
  | { type: 'tutorial' }
  | { type: 'read-mode' }
  | { type: 'numbers' }
  | { type: 'phrases' }
  | { type: 'letters' }
  | { type: 'compose' }
  | { type: 'settings' }
  | { type: 'parent' }
  | { type: 'listen-start' }
  | { type: 'listen-stop' }
  | { type: 'speech-on' }
  | { type: 'speech-off' }
  | { type: 'faster' }
  | { type: 'slower' }
  | { type: 'edit' }
  | { type: 'dictate' }
  | { type: 'offline' }
  | { type: 'cancel' }
  | { type: 'where-am-i' }
  | { type: 'set-location-interval'; interval: LocationIntervalId }
  | { type: 'find-phone' }
  | { type: 'stop-find-phone' }
  | { type: 'quadrant'; index: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 }
  | { type: 'group'; groupId: string }
  | { type: 'letter'; letter: string }
  | { type: 'unknown'; raw: string };

const YES = /^(yes|yeah|yep|yup|correct|ok|okay|sure|confirm|send it|do it)$/i;
const NO = /^(no|nope|nah|incorrect|cancel that|don't|do not)$/i;
const NEXT = /^(next|next question|another|continue)$/i;
const SKIP = /^(skip|skip question|pass|skip it)$/i;
const REPEAT = /^(repeat|again|say that again|what)$/i;
const HINT = /^(hint|clue|play (it|that) again|help me)$/i;
const BACK = /^(back|go back|previous)$/i;
const HOME = /^(home|go home|main (screen|menu)|keyboard)$/i;
const HELP = /^(help|help me|tour|instructions)$/i;
const MENU = /^(menu|more|more options)$/i;
const TUTORIAL = /^(tutorial|teach me the layout|show me around)$/i;
const READ = /^(read(ing)?( mode)?|large text|finger reading)$/i;
const NUMBERS = /^(numbers?|number lesson)$/i;
const PHRASES = /^(phrases?|phrase lesson)$/i;
const LETTERS = /^(letters?|alphabet)$/i;
const COMPOSE = /^(compose|write (a )?(message|email)|send (a )?(message|email)|new message)$/i;
const SETTINGS = /^(settings|preferences)$/i;
const PARENT = /^(parent(s)?( dashboard)?|dashboard)$/i;
const LISTEN_START = /^(listen|start listening|listen to me)$/i;
const LISTEN_STOP = /^(stop listening|don't listen)$/i;
const SPEECH_ON = /^(speech on|talk to me|turn (the )?speech on)$/i;
const SPEECH_OFF = /^(speech off|be quiet|turn (the )?speech off)$/i;
const FASTER = /^(faster|speed up|speak faster)$/i;
const SLOWER = /^(slower|slow down|speak slower)$/i;
const EDIT = /^(edit|change( it)?|fix( it)?)$/i;
const DICTATE = /^(dictate|replace|new description|I'll describe|i will describe)$/i;
const OFFLINE = /^(offline|describe (it )?myself|don't send( the photo)?)$/i;
const CANCEL = /^(cancel|stop|never mind|forget it)$/i;
const WHERE_AM_I = /^(where am i|where am I|what('?s| is) my location|current location)$/i;
const FIND_PHONE = /^(help me )?find my phone$|^(ring my phone|play (a )?sound( on my phone)?)$/i;
const STOP_FIND = /^(stop (finding|the beacon|find my phone)|i found it)$/i;

const ORDINAL: Record<string, 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8> = {
  one: 1, '1': 1, first: 1,
  two: 2, '2': 2, second: 2,
  three: 3, '3': 3, third: 3,
  four: 4, '4': 4, fourth: 4,
  five: 5, '5': 5, fifth: 5,
  six: 6, '6': 6, sixth: 6,
  seven: 7, '7': 7, seventh: 7,
  eight: 8, '8': 8, eighth: 8,
};

const POSITION: Record<string, 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8> = {
  'top left': 1,
  'top, second from the left': 2,
  'top mid left': 2,
  'top middle left': 2,
  'top, second from the right': 3,
  'top mid right': 3,
  'top middle right': 3,
  'top right': 4,
  'bottom left': 5,
  'bottom, second from the left': 6,
  'bottom mid left': 6,
  'bottom, second from the right': 7,
  'bottom mid right': 7,
  'bottom right': 8,
};

const TEXTURE: Record<string, 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8> = {
  smooth: 1,
  ridged: 2,
  dotted: 3,
  grooved: 4,
  bumpy: 5,
  woven: 6,
  sandy: 7,
  ribbed: 8,
};

const GROUPS: Record<string, string> = {
  'a b c': 'abc', abc: 'abc',
  'd e f': 'def', def: 'def',
  'g h i': 'ghi', ghi: 'ghi',
  'j k l': 'jkl', jkl: 'jkl',
  'm n o': 'mno', mno: 'mno',
  'p q r': 'pqr', pqr: 'pqr',
  's t u v': 'stuv', stuv: 'stuv',
  'w x y z': 'wxyz', wxyz: 'wxyz',
};

export function normalizeUtterance(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\w\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseVoiceCommand(raw: string): VoiceCommand {
  const text = normalizeUtterance(raw);
  if (!text) {
    return { type: 'unknown', raw };
  }
  if (YES.test(text)) return { type: 'yes' };
  if (NO.test(text)) return { type: 'no' };
  if (NEXT.test(text)) return { type: 'next' };
  if (SKIP.test(text)) return { type: 'skip' };
  if (REPEAT.test(text)) return { type: 'repeat' };
  if (HINT.test(text)) return { type: 'hint' };
  if (BACK.test(text)) return { type: 'back' };
  if (HOME.test(text)) return { type: 'home' };
  if (TUTORIAL.test(text)) return { type: 'tutorial' };
  if (HELP.test(text)) return { type: 'help' };
  if (MENU.test(text)) return { type: 'menu' };
  if (READ.test(text)) return { type: 'read-mode' };
  if (NUMBERS.test(text)) return { type: 'numbers' };
  if (PHRASES.test(text)) return { type: 'phrases' };
  if (LETTERS.test(text)) return { type: 'letters' };
  if (COMPOSE.test(text)) return { type: 'compose' };
  if (SETTINGS.test(text)) return { type: 'settings' };
  if (PARENT.test(text)) return { type: 'parent' };
  if (LISTEN_START.test(text)) return { type: 'listen-start' };
  if (LISTEN_STOP.test(text)) return { type: 'listen-stop' };
  if (SPEECH_ON.test(text)) return { type: 'speech-on' };
  if (SPEECH_OFF.test(text)) return { type: 'speech-off' };
  if (FASTER.test(text)) return { type: 'faster' };
  if (SLOWER.test(text)) return { type: 'slower' };
  if (EDIT.test(text)) return { type: 'edit' };
  if (DICTATE.test(text)) return { type: 'dictate' };
  if (OFFLINE.test(text)) return { type: 'offline' };
  if (WHERE_AM_I.test(text)) return { type: 'where-am-i' };
  if (FIND_PHONE.test(text)) return { type: 'find-phone' };
  if (STOP_FIND.test(text)) return { type: 'stop-find-phone' };
  const locationInterval = parseLocationIntervalCommand(text);
  if (locationInterval) return { type: 'set-location-interval', interval: locationInterval };
  if (CANCEL.test(text)) return { type: 'cancel' };

  const quadMatch = text.match(/^(quadrant|group|box)\s+(one|two|three|four|five|six|seven|eight|[1-8]|first|second|third|fourth|fifth|sixth|seventh|eighth)$/);
  if (quadMatch) {
    return { type: 'quadrant', index: ORDINAL[quadMatch[2]] };
  }

  for (const [phrase, index] of Object.entries(POSITION)) {
    if (text === phrase || text === `go to ${phrase}` || text === `open ${phrase}`) {
      return { type: 'quadrant', index };
    }
  }
  if (TEXTURE[text]) {
    return { type: 'quadrant', index: TEXTURE[text] };
  }

  const lettersOnly = text.replace(/^letters?\s+/, '');
  if (GROUPS[lettersOnly] || GROUPS[text]) {
    return { type: 'group', groupId: GROUPS[lettersOnly] ?? GROUPS[text] };
  }

  const letterMatch = text.match(/^(letter\s+)?([a-z])$/);
  if (letterMatch) {
    return { type: 'letter', letter: letterMatch[2].toUpperCase() };
  }

  return { type: 'unknown', raw };
}
