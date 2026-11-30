export const LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
] as const;

export type Letter = (typeof LETTERS)[number];

export const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
export type Digit = (typeof DIGITS)[number];

export type TrackId = 'letters' | 'numbers' | 'phrases';

export type QuadrantIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type ParentDestination = 'dashboard' | 'settings' | 'vision' | 'contacts' | 'reminders';

export type Route =
  | { name: 'home' }
  | { name: 'tutorial' }
  | { name: 'group'; groupId: string }
  | { name: 'question'; track: TrackId; groupId: string }
  | { name: 'reading' }
  | { name: 'numbers' }
  | { name: 'phrases' }
  | { name: 'menu' }
  | { name: 'tools' }
  | { name: 'help' }
  | { name: 'settings' }
  | { name: 'compose' }
  | { name: 'sos' }
  | { name: 'compass' }
  | { name: 'journal' }
  | { name: 'check-in' }
  | { name: 'scene-nav' }
  | { name: 'parent-gate'; next: ParentDestination }
  | { name: 'parent-dashboard' };
