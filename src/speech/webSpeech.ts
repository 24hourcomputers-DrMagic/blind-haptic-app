/**
 * Web Speech helpers aimed at Android Chrome:
 *  - speechSynthesis.speak() must run inside the user-gesture turn
 *    (no await on voices, no expo-speech async bridge).
 *  - Chrome often pauses the engine after cancel(); resume() is required.
 *  - voices may be empty until the voiceschanged event; we never wait.
 *  - Chrome can stall mid-utterance after ~15s; a pause/resume tick helps.
 */

export type WebSpeechSynth = {
  speaking: boolean;
  pending: boolean;
  paused: boolean;
  getVoices: () => WebSpeechVoice[];
  speak: (utterance: unknown) => void;
  cancel: () => void;
  pause: () => void;
  resume: () => void;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

export type WebSpeechVoice = {
  lang?: string;
  localService?: boolean;
  voiceURI?: string;
  name?: string;
  default?: boolean;
};

export type WebUtteranceInit = {
  text: string;
  lang: string;
  rate: number;
  voice?: WebSpeechVoice;
  volume?: number;
  onend?: () => void;
  onerror?: () => void;
};

export function pickEnglishVoice(voices: WebSpeechVoice[]): WebSpeechVoice | undefined {
  const list = voices ?? [];
  return (
    list.find((voice) => voice.lang === 'en-US' && voice.localService) ??
    list.find((voice) => voice.lang === 'en-US') ??
    list.find((voice) => (voice.lang ?? '').toLowerCase().startsWith('en')) ??
    list.find((voice) => voice.default) ??
    list[0]
  );
}

export function kickSpeechEngine(synth: WebSpeechSynth): void {
  try {
    if (synth.paused) synth.resume();
  } catch {
    // Some engines throw if there is nothing to resume.
  }
}

/**
 * Cancel any in-flight speech and immediately kick the engine so the next
 * speak() in this same turn is not left paused (Chrome cancel/pause bug).
 */
export function interruptWebSpeech(synth: WebSpeechSynth): void {
  try {
    if (synth.speaking || synth.pending) synth.cancel();
  } catch {
    // ignore
  }
  kickSpeechEngine(synth);
}

/** First-gesture unlock. Safe to call on every pointer down. */
export function unlockWebSpeech(synth: WebSpeechSynth): void {
  kickSpeechEngine(synth);
  try {
    synth.getVoices();
  } catch {
    // ignore
  }
}

export function prepareUtterance(
  text: string,
  voices: WebSpeechVoice[],
  options?: { rate?: number },
): WebUtteranceInit {
  const trimmed = text.trim();
  return {
    text: trimmed,
    lang: 'en-US',
    rate: options?.rate ?? 0.95,
    voice: pickEnglishVoice(voices),
  };
}

const STALL_TICK_MS = 10000;

/**
 * Speak immediately and synchronously. Any promise returned only waits for
 * the utterance to finish; it does not delay the speak() call itself.
 */
export function speakOnWeb(
  synth: WebSpeechSynth,
  createUtterance: (init: WebUtteranceInit) => unknown,
  text: string,
  options?: { rate?: number; interrupt?: boolean },
): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed) return Promise.resolve();
  if (options?.interrupt !== false) {
    interruptWebSpeech(synth);
  }
  const init = prepareUtterance(trimmed, safeVoices(synth), { rate: options?.rate });
  return new Promise((resolve) => {
    let settled = false;
    let tick: ReturnType<typeof setInterval> | undefined;
    const done = () => {
      if (settled) return;
      settled = true;
      if (tick) clearInterval(tick);
      resolve();
    };
    init.onend = done;
    init.onerror = done;
    const utterance = createUtterance(init);
    try {
      synth.speak(utterance);
    } catch {
      done();
      return;
    }
    kickSpeechEngine(synth);
    tick = setInterval(() => {
      if (!synth.speaking && !synth.pending) {
        done();
        return;
      }
      try {
        synth.pause();
        synth.resume();
      } catch {
        // ignore
      }
    }, STALL_TICK_MS);
  });
}

function safeVoices(synth: WebSpeechSynth): WebSpeechVoice[] {
  try {
    return synth.getVoices() ?? [];
  } catch {
    return [];
  }
}

export function startVoiceWatch(synth: WebSpeechSynth, onVoices?: (voices: WebSpeechVoice[]) => void): () => void {
  const ping = () => {
    onVoices?.(safeVoices(synth));
  };
  ping();
  synth.addEventListener?.('voiceschanged', ping);
  return () => synth.removeEventListener?.('voiceschanged', ping);
}
