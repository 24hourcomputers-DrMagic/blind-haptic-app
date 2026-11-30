/**
 * Outgoing email/message compose and send confirmation gate.
 *
 * A message is never sent unless the user gives an explicit spoken (or
 * typed, as fallback) "yes" after a full read-back: "Ready to send to X,
 * say yes to send."
 */

import type { DescriptionDraft } from '../photo/descriptionFlow';

export type Channel = 'email' | 'sms';

export type Recipient = {
  name: string;
  address: string;
  channel: Channel;
};

export type MessageDraft = {
  recipient: Recipient | null;
  body: string;
  photo: DescriptionDraft | null;
};

export type SendState =
  | { step: 'idle'; draft: MessageDraft }
  | { step: 'recipient'; draft: MessageDraft }
  | { step: 'body'; draft: MessageDraft }
  | { step: 'photo-optional'; draft: MessageDraft }
  | { step: 'readback'; draft: MessageDraft; spoken: string }
  | { step: 'awaiting-confirm'; draft: MessageDraft; spoken: string }
  | { step: 'sending'; draft: MessageDraft }
  | { step: 'sent'; draft: MessageDraft }
  | { step: 'cancelled'; draft: MessageDraft };

export type SendEvent =
  | { type: 'start'; channel?: Channel }
  | { type: 'set-recipient'; recipient: Recipient }
  | { type: 'set-body'; body: string }
  | { type: 'set-photo'; photo: DescriptionDraft }
  | { type: 'skip-photo' }
  | { type: 'ready-for-readback' }
  | { type: 'yes' }
  | { type: 'no' }
  | { type: 'edit' }
  | { type: 'cancel' }
  | { type: 'send-succeeded' }
  | { type: 'send-failed' };

export function emptyDraft(): MessageDraft {
  return { recipient: null, body: '', photo: null };
}

export function startCompose(): SendState {
  return { step: 'recipient', draft: emptyDraft() };
}

export function buildReadback(draft: MessageDraft): string {
  const who = draft.recipient
    ? `${draft.recipient.name}, ${draft.recipient.address}, by ${draft.recipient.channel}`
    : 'no recipient';
  const photo = draft.photo
    ? ` A photo is attached. The description is: ${draft.photo.text}.`
    : ' No photo is attached.';
  return `Ready to send to ${who}. The message is: ${draft.body || '(empty)'}.${photo} Say yes to send, or no to cancel.`;
}

export function canSend(draft: MessageDraft): boolean {
  return Boolean(draft.recipient && draft.body.trim());
}

/**
 * Reduce the compose/send state. The 'sending' step is the only step from
 * which a sender plugin may be invoked, and the only way to reach it is
 * an explicit yes after read-back.
 */
export function reduceSend(state: SendState, event: SendEvent): SendState {
  if (event.type === 'cancel') {
    return { step: 'cancelled', draft: state.draft };
  }
  if (event.type === 'start') {
    return startCompose();
  }

  switch (state.step) {
    case 'idle':
      return startCompose();
    case 'recipient':
      if (event.type === 'set-recipient') {
        return { step: 'body', draft: { ...state.draft, recipient: event.recipient } };
      }
      return state;
    case 'body':
      if (event.type === 'set-body') {
        return {
          step: 'photo-optional',
          draft: { ...state.draft, body: event.body },
        };
      }
      return state;
    case 'photo-optional':
      if (event.type === 'set-photo') {
        const draft = { ...state.draft, photo: event.photo };
        const spoken = buildReadback(draft);
        return { step: 'awaiting-confirm', draft, spoken };
      }
      if (event.type === 'skip-photo' || event.type === 'ready-for-readback') {
        const spoken = buildReadback(state.draft);
        return { step: 'awaiting-confirm', draft: state.draft, spoken };
      }
      return state;
    case 'readback':
      // Legacy alias: treat read-back as the confirmation prompt.
      return { step: 'awaiting-confirm', draft: state.draft, spoken: state.spoken };
    case 'awaiting-confirm':
      if (event.type === 'yes') {
        if (!canSend(state.draft)) {
          return state;
        }
        return { step: 'sending', draft: state.draft };
      }
      if (event.type === 'no') {
        return { step: 'cancelled', draft: state.draft };
      }
      if (event.type === 'edit') {
        return { step: 'body', draft: state.draft };
      }
      return state;
    case 'sending':
      if (event.type === 'send-succeeded') {
        return { step: 'sent', draft: state.draft };
      }
      if (event.type === 'send-failed') {
        return { step: 'awaiting-confirm', draft: state.draft, spoken: 'Sending failed. Say yes to try again, or no to cancel.' };
      }
      // A second yes while already sending must not start another send.
      return state;
    case 'sent':
    case 'cancelled':
      return state;
    default:
      return state;
  }
}

/** True only when the sender plugin is allowed to run. */
export function shouldDispatchSend(state: SendState): boolean {
  return state.step === 'sending';
}

export function messageBodyWithAltText(draft: MessageDraft): string {
  if (!draft.photo) {
    return draft.body;
  }
  return `${draft.body}\n\nPhoto description: ${draft.photo.text}`;
}
