/**
 * Emergency SOS state machine.
 *
 * Hard to trigger by accident: a 3 second hold, or the voice command
 * "SOS", both enter a confirmation step with a cancel window.
 * The machine never sends a message itself. After confirm + location,
 * the app may open the OS SMS/share sheet. iOS cannot silently send SMS.
 * We also do not silently send on Android, even if SEND_SMS could be granted.
 */

export const SOS_HOLD_MS = 3000;
export const SOS_CANCEL_WINDOW_MS = 8000;

export type TrustedContact = {
  id: string;
  name: string;
  address: string;
  channel: 'sms' | 'email';
};

export type SosLocation = {
  latitude: number;
  longitude: number;
  accuracy?: number;
  address?: string;
};

export type SosState =
  | { step: 'idle' }
  | { step: 'holding'; startedAt: number }
  | { step: 'confirm'; spoken: string; cancelUntil: number }
  | { step: 'locating' }
  | { step: 'ready'; location: SosLocation; message: string; spoken: string }
  | { step: 'opening-composer'; message: string; contacts: TrustedContact[] }
  | { step: 'call-911' }
  | { step: 'cancelled' };

export type SosEvent =
  | { type: 'hold-start'; now: number }
  | { type: 'hold-end'; now: number }
  | { type: 'voice-sos'; now: number }
  | { type: 'yes'; now: number }
  | { type: 'cancel' }
  | { type: 'call-911' }
  | { type: 'located'; location: SosLocation }
  | { type: 'locate-failed'; reason: string }
  | { type: 'open-composer'; contacts: TrustedContact[] };

export const SOS_CONFIRM_SPOKEN =
  'Emergency SOS. This is not a replacement for calling emergency services. Say call 911 to dial 911 now. If you want to share your location with your trusted contacts, say yes. You can say cancel during the next few seconds to stop.';

export function startSos(): SosState {
  return { step: 'idle' };
}

export function reduceSos(state: SosState, event: SosEvent): SosState {
  if (event.type === 'cancel') {
    return { step: 'cancelled' };
  }
  if (event.type === 'call-911') {
    return { step: 'call-911' };
  }

  switch (state.step) {
    case 'idle':
    case 'cancelled':
      if (event.type === 'hold-start') {
        return { step: 'holding', startedAt: event.now };
      }
      if (event.type === 'voice-sos') {
        return {
          step: 'confirm',
          spoken: SOS_CONFIRM_SPOKEN,
          cancelUntil: event.now + SOS_CANCEL_WINDOW_MS,
        };
      }
      return state;
    case 'holding':
      if (event.type === 'hold-end') {
        if (event.now - state.startedAt >= SOS_HOLD_MS) {
          return {
            step: 'confirm',
            spoken: SOS_CONFIRM_SPOKEN,
            cancelUntil: event.now + SOS_CANCEL_WINDOW_MS,
          };
        }
        return { step: 'idle' };
      }
      if (event.type === 'voice-sos') {
        return {
          step: 'confirm',
          spoken: SOS_CONFIRM_SPOKEN,
          cancelUntil: event.now + SOS_CANCEL_WINDOW_MS,
        };
      }
      return state;
    case 'confirm':
      if (event.type === 'yes') {
        if (event.now > state.cancelUntil) {
          return { step: 'cancelled' };
        }
        return { step: 'locating' };
      }
      return state;
    case 'locating':
      if (event.type === 'located') {
        const message = buildSosMessage(event.location);
        return {
          step: 'ready',
          location: event.location,
          message,
          spoken: `Your location is ${event.location.address ?? 'available as coordinates only'}. ${message} Say yes to open a message to your trusted contacts. The phone will still ask you to send. Or say call 911, or cancel.`,
        };
      }
      if (event.type === 'locate-failed') {
        return {
          step: 'ready',
          location: { latitude: 0, longitude: 0, address: 'Location unavailable' },
          message: `Emergency SOS from Haptic Letters. Location could not be found. ${event.reason} This is not a 911 call.`,
          spoken: `I could not find your location. ${event.reason} You can still say call 911, or cancel.`,
        };
      }
      return state;
    case 'ready':
      if (event.type === 'yes' || event.type === 'open-composer') {
        const contacts = event.type === 'open-composer' ? event.contacts : [];
        return { step: 'opening-composer', message: state.message, contacts };
      }
      return state;
    case 'opening-composer':
    case 'call-911':
      return state;
    default:
      return state;
  }
}

export function buildSosMessage(location: SosLocation): string {
  const maps = `https://maps.google.com/?q=${location.latitude},${location.longitude}`;
  const address = location.address ?? `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`;
  return `Emergency SOS from Haptic Letters. This is not a 911 call. My location is: ${address}. Map: ${maps}`;
}

export function holdProgress(state: SosState, now: number): number {
  if (state.step !== 'holding') return 0;
  return Math.min(1, (now - state.startedAt) / SOS_HOLD_MS);
}
