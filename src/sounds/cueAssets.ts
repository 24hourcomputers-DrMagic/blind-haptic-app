import type { CueId } from './cueMap';

/**
 * Metro requires static `require()` paths for bundled assets.
 * Keep this list in sync with CUE_IDS in cueMap.ts and files in assets/cues.
 */
export const CUE_ASSETS: Record<CueId, number> = {
  'quadrant-1': require('../../assets/cues/quadrant-1.wav'),
  'quadrant-2': require('../../assets/cues/quadrant-2.wav'),
  'quadrant-3': require('../../assets/cues/quadrant-3.wav'),
  'quadrant-4': require('../../assets/cues/quadrant-4.wav'),
  'quadrant-5': require('../../assets/cues/quadrant-5.wav'),
  'quadrant-6': require('../../assets/cues/quadrant-6.wav'),
  'quadrant-7': require('../../assets/cues/quadrant-7.wav'),
  'quadrant-8': require('../../assets/cues/quadrant-8.wav'),
  'action-yes': require('../../assets/cues/action-yes.wav'),
  'action-no': require('../../assets/cues/action-no.wav'),
  'action-next': require('../../assets/cues/action-next.wav'),
  'action-skip': require('../../assets/cues/action-skip.wav'),
  'action-back': require('../../assets/cues/action-back.wav'),
  'action-repeat': require('../../assets/cues/action-repeat.wav'),
  'action-hint': require('../../assets/cues/action-hint.wav'),
  'action-home': require('../../assets/cues/action-home.wav'),
  'state-welcome': require('../../assets/cues/state-welcome.wav'),
  'state-question': require('../../assets/cues/state-question.wav'),
  'state-correct': require('../../assets/cues/state-correct.wav'),
  'state-incorrect': require('../../assets/cues/state-incorrect.wav'),
  'state-complete': require('../../assets/cues/state-complete.wav'),
  'state-listen-start': require('../../assets/cues/state-listen-start.wav'),
  'state-listen-stop': require('../../assets/cues/state-listen-stop.wav'),
  'state-error': require('../../assets/cues/state-error.wav'),
  'state-explore': require('../../assets/cues/state-explore.wav'),
};
