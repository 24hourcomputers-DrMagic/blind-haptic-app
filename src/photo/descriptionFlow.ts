/**
 * State machine for generating, reviewing, and confirming a photo
 * description before the photo is uploaded or attached to a message.
 *
 * The photo must not leave the device until the user is warned that an
 * online describer will send it off-device, and says yes. Photos of
 * people are sensitive.
 */

export type DescriberMode = 'online' | 'offline';

export type DescriptionDraft = {
  uri: string;
  text: string;
  source: DescriberMode | 'voice' | 'edited';
  leftDevice: boolean;
};

export type DescriptionState =
  | { step: 'idle' }
  | { step: 'chosen'; uri: string }
  | {
      step: 'privacy-warning';
      uri: string;
      spoken: string;
    }
  | { step: 'describing'; uri: string; mode: DescriberMode }
  | {
      step: 'review';
      draft: DescriptionDraft;
      spoken: string;
    }
  | { step: 'dictating'; uri: string; previous?: DescriptionDraft }
  | { step: 'confirmed'; draft: DescriptionDraft }
  | { step: 'cancelled' };

export type DescriptionEvent =
  | { type: 'choose'; uri: string }
  | { type: 'request-online' }
  | { type: 'request-offline' }
  | { type: 'described'; text: string; mode: DescriberMode; leftDevice: boolean }
  | { type: 'describe-failed'; reason: string }
  | { type: 'yes' }
  | { type: 'no' }
  | { type: 'edit' }
  | { type: 'dictate' }
  | { type: 'dictated'; text: string }
  | { type: 'cancel' };

const ONLINE_WARNING =
  'This photo will be sent off the device to generate a description. Photos of people are sensitive. Say yes to continue, or say offline to describe it yourself by voice.';

function reviewSpoken(draft: DescriptionDraft): string {
  const origin = draft.leftDevice
    ? 'This description was generated off the device.'
    : 'This description was created on the device, or by you.';
  return `${origin} The description is: ${draft.text}. Say yes to keep it, no or dictate to replace it by voice, or edit.`;
}

export function startDescription(): DescriptionState {
  return { step: 'idle' };
}

export function reduceDescription(
  state: DescriptionState,
  event: DescriptionEvent,
): DescriptionState {
  if (event.type === 'cancel') {
    return { step: 'cancelled' };
  }

  switch (state.step) {
    case 'idle':
      if (event.type === 'choose') {
        return { step: 'chosen', uri: event.uri };
      }
      return state;
    case 'chosen':
      if (event.type === 'request-online') {
        return { step: 'privacy-warning', uri: state.uri, spoken: ONLINE_WARNING };
      }
      if (event.type === 'request-offline' || event.type === 'dictate') {
        return { step: 'dictating', uri: state.uri };
      }
      return state;
    case 'privacy-warning':
      if (event.type === 'yes') {
        return { step: 'describing', uri: state.uri, mode: 'online' };
      }
      if (event.type === 'no' || event.type === 'request-offline' || event.type === 'dictate') {
        return { step: 'dictating', uri: state.uri };
      }
      return state;
    case 'describing':
      if (event.type === 'described') {
        const draft: DescriptionDraft = {
          uri: state.uri,
          text: event.text,
          source: event.mode,
          leftDevice: event.leftDevice,
        };
        return { step: 'review', draft, spoken: reviewSpoken(draft) };
      }
      if (event.type === 'describe-failed') {
        return {
          step: 'dictating',
          uri: state.uri,
          previous: undefined,
        };
      }
      return state;
    case 'review':
      if (event.type === 'yes') {
        return { step: 'confirmed', draft: state.draft };
      }
      if (event.type === 'no' || event.type === 'dictate' || event.type === 'edit') {
        return { step: 'dictating', uri: state.draft.uri, previous: state.draft };
      }
      return state;
    case 'dictating':
      if (event.type === 'dictated') {
        const text = event.text.trim();
        if (!text) {
          return state;
        }
        const draft: DescriptionDraft = {
          uri: state.uri,
          text,
          source: 'voice',
          leftDevice: false,
        };
        return { step: 'review', draft, spoken: reviewSpoken(draft) };
      }
      return state;
    case 'confirmed':
    case 'cancelled':
      if (event.type === 'choose') {
        return { step: 'chosen', uri: event.uri };
      }
      return state;
    default:
      return state;
  }
}

export function canAttachPhoto(state: DescriptionState): boolean {
  return state.step === 'confirmed';
}
