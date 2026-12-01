import { SOS_HOLD_MS } from './mapping';

export type EmergencyContact = {
  name: string;
  phone: string;
};

export type SosStep = 'idle' | 'holding' | 'active' | 'awaiting-contact';

export type SosState = {
  step: SosStep;
  holdStartedAt: number | null;
  contact: EmergencyContact | null;
  lastSpoken: string;
  beaconOn: boolean;
};

export type SosEvent =
  | { type: 'hold-start'; now: number }
  | { type: 'hold-end'; now: number }
  | { type: 'hold-tick'; now: number }
  | { type: 'cancel' }
  | { type: 'call-911' }
  | { type: 'call-contact' }
  | { type: 'share-location' }
  | { type: 'repeat' }
  | { type: 'help' }
  | { type: 'location-ready'; address: string; mapsUrl: string }
  | { type: 'location-denied' }
  | { type: 'start-set-contact' }
  | { type: 'contact-heard'; name?: string; phone: string }
  | { type: 'contact-saved'; contact: EmergencyContact };

export type SosEffect =
  | { type: 'speak'; text: string; urgent?: boolean }
  | { type: 'start-beacon' }
  | { type: 'stop-beacon' }
  | { type: 'dial'; number: string }
  | { type: 'open-sms'; phone: string | null; body: string }
  | { type: 'request-location' }
  | { type: 'listen-for-contact' };

export const SOS_ACTIVE_SPEECH =
  'SOS is active. Top left Call 911. Top center Call my contact. Top right Share my location. Bottom left Repeat. Bottom center Cancel SOS. Bottom right Help. This is not a substitute for calling emergency services.';

export const SOS_HOLD_SPEECH = 'Keep holding for SOS.';

export function startSosState(contact: EmergencyContact | null = null): SosState {
  return { step: 'idle', holdStartedAt: null, contact, lastSpoken: '', beaconOn: false };
}

export function holdProgress(state: SosState, now: number): number {
  if (state.step !== 'holding' || state.holdStartedAt === null) return 0;
  return Math.min(1, (now - state.holdStartedAt) / SOS_HOLD_MS);
}

function spoken(state: SosState, effects: SosEffect[], text: string, urgent = false): { state: SosState; effects: SosEffect[] } {
  return {
    state: { ...state, lastSpoken: text },
    effects: [...effects, { type: 'speak', text, urgent }],
  };
}

export function reduceSos(state: SosState, event: SosEvent): { state: SosState; effects: SosEffect[] } {
  switch (event.type) {
    case 'hold-start': {
      if (state.step === 'active' || state.step === 'awaiting-contact') {
        return { state, effects: [] };
      }
      return spoken(
        { ...state, step: 'holding', holdStartedAt: event.now },
        [],
        SOS_HOLD_SPEECH,
      );
    }
    case 'hold-end': {
      if (state.step !== 'holding') return { state, effects: [] };
      if (event.now - (state.holdStartedAt ?? event.now) >= SOS_HOLD_MS) {
        return activate(state);
      }
      return { state: { ...state, step: 'idle', holdStartedAt: null }, effects: [] };
    }
    case 'hold-tick': {
      if (state.step !== 'holding') return { state, effects: [] };
      if (event.now - (state.holdStartedAt ?? event.now) >= SOS_HOLD_MS) {
        return activate(state);
      }
      return { state, effects: [] };
    }
    case 'cancel': {
      if (state.step === 'idle') return { state, effects: [] };
      return spoken(
        { ...state, step: 'idle', holdStartedAt: null, beaconOn: false, lastSpoken: 'SOS cancelled.' },
        [{ type: 'stop-beacon' }],
        'SOS cancelled.',
      );
    }
    case 'call-911': {
      if (state.step !== 'active' && state.step !== 'awaiting-contact') {
        return { state, effects: [] };
      }
      return spoken(
        { ...state, step: 'active' },
        [{ type: 'dial', number: '911' }],
        'Calling 911. Your phone may ask you to confirm. This app cannot place the call without that confirmation on some phones.',
        true,
      );
    }
    case 'call-contact': {
      if (state.step !== 'active' && state.step !== 'awaiting-contact') {
        return { state, effects: [] };
      }
      if (!state.contact) {
        return spoken(
          { ...state, step: 'awaiting-contact' },
          [{ type: 'listen-for-contact' }],
          'No emergency contact is saved. You can say a phone number now to set one, or touch Call 911 at the top left. Say set my emergency contact anytime.',
          true,
        );
      }
      return spoken(
        state,
        [{ type: 'dial', number: state.contact.phone }],
        `Calling ${state.contact.name}, ${state.contact.phone}. Your phone may ask you to confirm.`,
        true,
      );
    }
    case 'share-location': {
      if (state.step !== 'active' && state.step !== 'awaiting-contact') {
        return { state, effects: [] };
      }
      return {
        state: { ...state, lastSpoken: 'Finding your location.' },
        effects: [
          { type: 'speak', text: 'Finding your location.', urgent: true },
          { type: 'request-location' },
        ],
      };
    }
    case 'location-ready': {
      const body = `SOS from Haptic Letters. This is not a 911 call by itself. My location is: ${event.address}. Map: ${event.mapsUrl}`;
      const who = state.contact
        ? `I will open a message to ${state.contact.name}`
        : 'No emergency contact is saved, so I will open a message for you to choose a recipient';
      const text = `You are at ${event.address}. ${who}. Your phone will show a message sheet. You must tap send yourself. This app cannot send a text silently.`;
      return {
        state: { ...state, step: 'active', lastSpoken: text },
        effects: [
          { type: 'speak', text, urgent: true },
          { type: 'open-sms', phone: state.contact?.phone ?? null, body },
        ],
      };
    }
    case 'location-denied': {
      const text =
        'I could not get your location. Location permission may be off. You can still call 911 at the top left, or call your contact.';
      return spoken({ ...state, step: 'active' }, [], text, true);
    }
    case 'repeat': {
      const text = state.lastSpoken || (state.step === 'active' ? SOS_ACTIVE_SPEECH : SOS_HOLD_SPEECH);
      return spoken(state, [], text, state.step === 'active');
    }
    case 'help': {
      const text =
        state.step === 'active' || state.step === 'awaiting-contact'
          ? `${SOS_ACTIVE_SPEECH} ${state.contact ? `Your emergency contact is ${state.contact.name}, ${state.contact.phone}.` : 'No emergency contact is saved.'}`
          : SOS_HOLD_SPEECH;
      return spoken(state, [], text, state.step !== 'idle');
    }
    case 'start-set-contact': {
      return spoken(
        { ...state, step: state.step === 'idle' ? 'idle' : 'awaiting-contact' },
        [{ type: 'listen-for-contact' }],
        'Say the phone number for your emergency contact, with the area code.',
      );
    }
    case 'contact-heard': {
      const phone = normalizePhone(event.phone);
      if (!phone) {
        return spoken(state, [{ type: 'listen-for-contact' }], 'I did not hear a phone number. Please say the number again, or touch Cancel SOS.');
      }
      const name = event.name?.trim() || 'my emergency contact';
      return spoken(
        { ...state, contact: { name, phone }, step: state.step === 'awaiting-contact' ? 'active' : state.step },
        [],
        `Saved ${name} at ${phone}. Touch Call my contact twice to call, or say the number again to change it.`,
      );
    }
    case 'contact-saved': {
      return spoken(
        { ...state, contact: event.contact },
        [],
        `Saved ${event.contact.name} at ${event.contact.phone}.`,
      );
    }
    default:
      return { state, effects: [] };
  }
}

function activate(state: SosState): { state: SosState; effects: SosEffect[] } {
  const next: SosState = {
    ...state,
    step: 'active',
    holdStartedAt: null,
    beaconOn: true,
    lastSpoken: SOS_ACTIVE_SPEECH,
  };
  return {
    state: next,
    effects: [
      { type: 'speak', text: 'SOS is active. ' + SOS_ACTIVE_SPEECH, urgent: true },
      { type: 'start-beacon' },
    ],
  };
}

export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, '');
  const just = digits.replace(/^\+/, '');
  if (just.length < 7 || just.length > 15) return null;
  if (digits.startsWith('+')) return `+${just}`;
  return just;
}

export function parseSpokenPhone(utterance: string): string | null {
  const words: Record<string, string> = {
    zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4',
    five: '5', six: '6', seven: '7', eight: '8', nine: '9',
  };
  const replaced = utterance
    .toLowerCase()
    .split(/[\s,-]+/)
    .map((part) => words[part] ?? part)
    .join(' ');
  return normalizePhone(replaced);
}
