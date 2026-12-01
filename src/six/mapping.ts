import type { SixId } from './hitMap';
import type { CueId } from '../sounds/cueMap';

export type SixRole = 'letters' | 'numbers' | 'phrases' | 'repeat' | 'yes' | 'help';

export type SosRole = 'call-911' | 'call-contact' | 'share-location' | 'repeat' | 'cancel' | 'help';

export type QuadrantInfo = {
  id: SixId;
  role: SixRole;
  name: string;
  position: string;
  cue: CueId;
  /** Short label shown on screen for a seeing adult. */
  label: string;
};

export const LEARNING_QUADRANTS: Record<SixId, QuadrantInfo> = {
  1: {
    id: 1,
    role: 'letters',
    name: 'Letters',
    label: 'Letters',
    position: 'top left',
    cue: 'quadrant-1',
  },
  2: {
    id: 2,
    role: 'numbers',
    name: 'Numbers',
    label: 'Numbers',
    position: 'top center',
    cue: 'quadrant-2',
  },
  3: {
    id: 3,
    role: 'phrases',
    name: 'Phrases',
    label: 'Phrases',
    position: 'top right',
    cue: 'quadrant-3',
  },
  4: {
    id: 4,
    role: 'repeat',
    name: 'Repeat',
    label: 'Repeat',
    position: 'bottom left',
    cue: 'quadrant-4',
  },
  5: {
    id: 5,
    role: 'yes',
    name: 'Yes',
    label: 'Yes',
    position: 'bottom center',
    cue: 'quadrant-5',
  },
  6: {
    id: 6,
    role: 'help',
    name: 'Help',
    label: 'Help',
    position: 'bottom right',
    cue: 'quadrant-6',
  },
};

export const SOS_QUADRANTS: Record<SixId, { id: SixId; role: SosRole; name: string; label: string; position: string; cue: CueId }> = {
  1: { id: 1, role: 'call-911', name: 'Call 911', label: 'Call 911', position: 'top left', cue: 'quadrant-1' },
  2: { id: 2, role: 'call-contact', name: 'Call my contact', label: 'Call contact', position: 'top center', cue: 'quadrant-2' },
  3: { id: 3, role: 'share-location', name: 'Share my location', label: 'Share location', position: 'top right', cue: 'quadrant-3' },
  4: { id: 4, role: 'repeat', name: 'Repeat', label: 'Repeat', position: 'bottom left', cue: 'quadrant-4' },
  5: { id: 5, role: 'cancel', name: 'Cancel SOS', label: 'Cancel SOS', position: 'bottom center', cue: 'quadrant-5' },
  6: { id: 6, role: 'help', name: 'Help', label: 'Help', position: 'bottom right', cue: 'quadrant-6' },
};

/** Help is the long-press SOS quadrant. */
export const SOS_HOLD_QUADRANT: SixId = 6;

export const SOS_HOLD_MS = 2000;

export function learningAnnouncement(id: SixId): string {
  const q = LEARNING_QUADRANTS[id];
  return `${q.name}, ${q.position}.`;
}

export function sosAnnouncement(id: SixId): string {
  const q = SOS_QUADRANTS[id];
  return `${q.name}, ${q.position}.`;
}

export const HELP_SPOKEN =
  'This screen has six quadrants. Top left Letters, top center Numbers, top right Phrases. Bottom left Repeat, bottom center Yes, bottom right Help. Touch a quadrant to hear its name. Touch it a second time to use it. Touch Letters, Numbers, or Phrases twice to learn. Touch Yes if the answer is yes, or say no. Touch Repeat to hear that again. Touch Help to hear this. Hold Help for two seconds if you need SOS.';

export const SOS_HELP_SPOKEN =
  'SOS is active. Top left Call 911. Top center Call my contact. Top right Share my location. Bottom left Repeat. Bottom center Cancel SOS. Bottom right Help. Touch a quadrant twice to use it. This is not a substitute for emergency services. The beacon only plays while this app is open.';
