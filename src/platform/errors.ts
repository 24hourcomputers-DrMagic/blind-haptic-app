/**
 * Spoken (and captioned) fallbacks for every recoverable failure.
 * The app must never crash or go silent; Home and Help always remain available.
 */
export const SPOKEN_ERRORS = {
  cameraDenied:
    'Camera permission is denied. I cannot open the camera. Press Home to go back, or allow the camera in your browser settings and try again.',
  cameraUnavailable:
    'No camera is available on this device. Press Home to go back. You can still use lessons, Help, and SOS.',
  cameraInUse:
    'The camera is already in use or the requested mode is not supported. I closed it. Press Home, then try Camera again.',
  detectorFailed:
    'I could not load the detailed detector. I will use a simpler light and motion view instead.',
  detectorTimeout:
    'The detector is taking too long, so I switched to a simpler view.',
  ocrFailed:
    'I could not read the text. Try holding the camera steadier, or press again to retry. Press Home to go back.',
  ocrNoText: 'No text found.',
  geoDenied:
    'Location permission is denied. I cannot give turn-by-turn directions. You can still set a destination and hear the walking route overview if you type it. Press Home to go back, or allow location and try again.',
  geoUnavailable:
    'I could not get your location. Directions may be limited. Press Home to go back, or try again outside.',
  speechUnavailable:
    'Spoken voice is not available in this browser. I will show what I would have said as captions. Press Home or Help at any time.',
  micDenied:
    'Microphone permission is denied. I cannot listen for a destination. Use the large text box to type it, then press Confirm. Press Home to go back.',
  micUnavailable:
    'I cannot use speech recognition on this device. Use the large text box to type a destination, then press Confirm.',
  routeFailed:
    'I could not get walking directions right now. The public map service may be busy or unavailable. Press Home to go back, or try again in a moment.',
  geocodeFailed:
    'I could not find that place. Try a simpler address, or press Help me get somewhere to set it again.',
  offline:
    'You appear to be offline. I cannot fetch live directions or load the reader until you are back online. Press Home to go back.',
} as const;

export type SpokenErrorId = keyof typeof SPOKEN_ERRORS;

export function spokenError(id: SpokenErrorId): string {
  return SPOKEN_ERRORS[id];
}
