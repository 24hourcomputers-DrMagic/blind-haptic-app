import { describe, expect, it, vi } from 'vitest';

import {
  interruptWebSpeech,
  kickSpeechEngine,
  pickEnglishVoice,
  prepareUtterance,
  speakOnWeb,
  startVoiceWatch,
  unlockWebSpeech,
  type WebSpeechSynth,
  type WebSpeechVoice,
  type WebUtteranceInit,
} from './webSpeech';

function fakeSynth(overrides: Partial<WebSpeechSynth> = {}): WebSpeechSynth & { spoken: WebUtteranceInit[] } {
  const spoken: WebUtteranceInit[] = [];
  const synth: WebSpeechSynth & { spoken: WebUtteranceInit[] } = {
    speaking: false,
    pending: false,
    paused: false,
    spoken,
    getVoices: () => [],
    speak: (utterance) => {
      spoken.push(utterance as WebUtteranceInit);
      synth.speaking = true;
    },
    cancel: () => {
      synth.speaking = false;
      synth.pending = false;
      // Reproduce the Chrome bug: cancel leaves the engine paused.
      synth.paused = true;
    },
    pause: () => {
      synth.paused = true;
    },
    resume: () => {
      synth.paused = false;
    },
    ...overrides,
  };
  return synth;
}

describe('Android Chrome speech helpers', () => {
  it('picks an English voice without waiting, including when the list is still empty', () => {
    expect(pickEnglishVoice([])).toBeUndefined();
    const voices: WebSpeechVoice[] = [
      { lang: 'fr-FR', name: 'French' },
      { lang: 'en-GB', name: 'UK', localService: true },
      { lang: 'en-US', name: 'US remote', localService: false },
      { lang: 'en-US', name: 'US local', localService: true },
    ];
    expect(pickEnglishVoice(voices)?.name).toBe('US local');
    expect(pickEnglishVoice(voices.slice(0, 3))?.name).toBe('US remote');
    expect(pickEnglishVoice(voices.slice(0, 2))?.name).toBe('UK');
  });

  it('resumes after cancel so a following speak is not left paused', () => {
    const synth = fakeSynth({ speaking: true });
    interruptWebSpeech(synth);
    expect(synth.speaking).toBe(false);
    expect(synth.paused).toBe(false);
  });

  it('unlocks the engine and primes voices on a user gesture', () => {
    const getVoices = vi.fn(() => []);
    const synth = fakeSynth({ paused: true, getVoices });
    unlockWebSpeech(synth);
    expect(synth.paused).toBe(false);
    expect(getVoices).toHaveBeenCalled();
  });

  it('speaks synchronously in the same turn and cancels in-flight speech first', () => {
    const synth = fakeSynth({
      speaking: true,
      getVoices: () => [{ lang: 'en-US', name: 'US', localService: true }],
    });
    const create = (init: WebUtteranceInit) => init;
    const pending = speakOnWeb(synth, create, 'Letters');
    expect(synth.spoken).toHaveLength(1);
    expect(synth.spoken[0]?.text).toBe('Letters');
    expect(synth.spoken[0]?.lang).toBe('en-US');
    expect(synth.spoken[0]?.voice?.name).toBe('US');
    expect(synth.paused).toBe(false);
    synth.spoken[0]?.onend?.();
    return expect(pending).resolves.toBeUndefined();
  });

  it('does not await voiceschanged before speaking', () => {
    const synth = fakeSynth({
      getVoices: () => [],
      addEventListener: () => {
        throw new Error('must not wait for voiceschanged');
      },
    });
    speakOnWeb(synth, (init) => init, 'Help');
    expect(synth.spoken[0]?.text).toBe('Help');
    expect(synth.spoken[0]?.voice).toBeUndefined();
  });

  it('watches voiceschanged later without blocking the first utterance', () => {
    const listeners: Record<string, () => void> = {};
    let voices: WebSpeechVoice[] = [];
    const synth = fakeSynth({
      getVoices: () => voices,
      addEventListener: (type, listener) => {
        listeners[type] = listener;
      },
      removeEventListener: (type) => {
        delete listeners[type];
      },
    });
    const seen: string[] = [];
    const stop = startVoiceWatch(synth, (list) => {
      seen.push(list.map((v) => v.name).join(',') || '(empty)');
    });
    expect(seen).toEqual(['(empty)']);
    voices = [{ lang: 'en-US', name: 'Late' }];
    listeners.voiceschanged?.();
    expect(seen).toEqual(['(empty)', 'Late']);
    stop();
    expect(listeners.voiceschanged).toBeUndefined();
  });

  it('builds an utterance from whatever voices are already loaded', () => {
    const init = prepareUtterance('  Repeat  ', [{ lang: 'en-US', name: 'US' }]);
    expect(init.text).toBe('Repeat');
    expect(init.voice?.name).toBe('US');
    expect(init.rate).toBe(0.95);
  });

  it('kickSpeechEngine resumes a paused synth', () => {
    const synth = fakeSynth({ paused: true });
    kickSpeechEngine(synth);
    expect(synth.paused).toBe(false);
  });
});
