/**
 * Speech-to-text abstraction.
 *
 * Uses expo-speech-recognition when a development or production build
 * provides it. In Expo Go, or when the recognizer is missing, callers
 * should fall back to the typed command bar.
 *
 * On-device recognition is the default (offline language pack required).
 * Cloud recognition is used only when allowCloudStt is true.
 */

export type ListenAvailability = {
  available: boolean;
  reason?: string;
};

export type StartListenOptions = {
  allowCloudStt: boolean;
  onResult: (transcript: string, isFinal: boolean) => void;
  onError: (message: string) => void;
};

type Subscription = { remove: () => void };

let listeners: Subscription[] = [];

export async function getListenAvailability(): Promise<ListenAvailability> {
  try {
    const mod = await import('expo-speech-recognition');
    const available = mod.ExpoSpeechRecognitionModule.isRecognitionAvailable();
    if (!available) {
      return {
        available: false,
        reason:
          'Speech recognition is not available. Use a development build with a downloaded language pack, or type a command.',
      };
    }
    return { available: true };
  } catch {
    return {
      available: false,
      reason:
        'Speech recognition needs a development or production build (it is not fully available in Expo Go). You can type commands instead.',
    };
  }
}

export async function startListening(options: StartListenOptions): Promise<void> {
  await stopListening();
  const availability = await getListenAvailability();
  if (!availability.available) {
    options.onError(availability.reason ?? 'Speech recognition is not available.');
    return;
  }
  const { ExpoSpeechRecognitionModule } = await import('expo-speech-recognition');
  const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
  if (!permission.granted) {
    options.onError('Microphone or speech permission was not granted. You can type a command instead.');
    return;
  }

  listeners.push(
    ExpoSpeechRecognitionModule.addListener('result', (event) => {
      const transcript = event.results?.[0]?.transcript ?? '';
      if (transcript) {
        options.onResult(transcript, Boolean(event.isFinal));
      }
    }),
  );
  listeners.push(
    ExpoSpeechRecognitionModule.addListener('error', (event) => {
      const message =
        (event as { message?: string; error?: string }).message ??
        (event as { error?: string }).error ??
        'Speech recognition error';
      options.onError(message);
    }),
  );

  ExpoSpeechRecognitionModule.start({
    lang: 'en-US',
    interimResults: false,
    continuous: false,
    requiresOnDeviceRecognition: !options.allowCloudStt,
    addsPunctuation: false,
  });
}

export async function stopListening(): Promise<void> {
  try {
    const { ExpoSpeechRecognitionModule } = await import('expo-speech-recognition');
    ExpoSpeechRecognitionModule.stop();
  } catch {
    // module may be missing
  }
  for (const sub of listeners) {
    try {
      sub.remove();
    } catch {
      // already removed
    }
  }
  listeners = [];
}
