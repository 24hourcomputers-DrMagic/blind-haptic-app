import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Dimensions,
  Linking,
  Platform,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import * as SMS from 'expo-sms';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { playHapticPattern } from './src/haptics/engine';
import { QUADRANT_PATTERNS } from './src/haptics/mapping';
import { LETTER_PATTERNS } from './src/haptics/mapping';
import { DIGIT_PATTERNS } from './src/haptics/numbers';
import { encodeWord } from './src/haptics/mapping';
import { getCurrentFix } from './src/location/getFix';
import { playCue } from './src/sounds/playCue';
import type { CueId } from './src/sounds/cueMap';
import { speak as speakRaw, stopSpeaking } from './src/speech/speak';
import { startListening, stopListening } from './src/speech/listen';
import { startBeacon, stopBeacon, tickBeacon, type BeaconState } from './src/findphone/beacon';
import { colors, typography } from './src/theme';
import { quadrantAt, type SixId } from './src/six/hitMap';
import { WEB_FULLSCREEN_CSS, layerSize } from './src/six/layerSize';
import {
  HELP_SPOKEN,
  LEARNING_QUADRANTS,
  SOS_HOLD_MS,
  SOS_HOLD_QUADRANT,
  SOS_QUADRANTS,
  learningAnnouncement,
  sosAnnouncement,
  type SixRole,
} from './src/six/mapping';
import { onTouchDown, startTouchState, type TouchState } from './src/six/touch';
import {
  answerNo,
  answerYes,
  helpSpeech,
  openTrack,
  repeat,
  startLesson,
  type LessonState,
  type Track,
} from './src/six/lesson';
import {
  parseSpokenPhone,
  reduceSos,
  startSosState,
  type EmergencyContact,
  type SosEffect,
  type SosState,
} from './src/six/sos';
import { parseSixCommand } from './src/six/commands';
import type { Letter } from './src/types';

const CONTACT_KEY = 'haptic-letters/emergency-contact-v1';

async function speakNow(text: string, urgent = false): Promise<void> {
  stopSpeaking();
  recordTestHook({ lastSpoken: text });
  await speakRaw(text, { interrupt: true, rate: urgent ? 0.95 : 0.95 });
}

function recordTestHook(partial: { lastSpoken?: string; lastQuadrant?: number }): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const current = window.__HL ?? { lastSpoken: '', lastQuadrant: null };
  window.__HL = { ...current, ...partial };
}

declare global {
  // eslint-disable-next-line no-var
  var __HL: { lastSpoken: string; lastQuadrant: number | null } | undefined;
  interface Window {
    __HL?: { lastSpoken: string; lastQuadrant: number | null };
  }
}

export default function App() {
  const [windowSize, setWindowSize] = useState(() => {
    const win = Dimensions.get('window');
    return { width: win.width, height: win.height };
  });
  const [layoutSize, setLayoutSize] = useState({ width: 0, height: 0 });
  const size = layerSize(windowSize, layoutSize);
  const [screenReader, setScreenReader] = useState(false);
  const [lesson, setLesson] = useState<LessonState>(startLesson());
  const [sos, setSos] = useState<SosState>(startSosState());
  const lessonRef = useRef(lesson);
  const sosRef = useRef(sos);
  lessonRef.current = lesson;
  sosRef.current = sos;
  const touchRef = useRef<TouchState>(startTouchState());
  const holdTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const beaconRef = useRef<BeaconState>(stopBeacon());
  const beaconTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled()
      .then(setScreenReader)
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    AsyncStorage.getItem(CONTACT_KEY)
      .then((raw) => {
        if (!raw) return;
        try {
          const contact = JSON.parse(raw) as EmergencyContact;
          setSos((current) => ({ ...current, contact }));
        } catch {
          // ignore bad data
        }
      })
      .catch(() => undefined);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const readWindow = () => {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const view = window.visualViewport;
        setWindowSize({
          width: Math.round(view?.width ?? window.innerWidth),
          height: Math.round(view?.height ?? window.innerHeight),
        });
        return;
      }
      setWindowSize(Dimensions.get('window'));
    };
    readWindow();
    const dim = Dimensions.addEventListener('change', readWindow);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const id = 'haptic-letters-fullscreen';
      if (!document.getElementById(id)) {
        const style = document.createElement('style');
        style.id = id;
        style.textContent = WEB_FULLSCREEN_CSS;
        document.head.appendChild(style);
      }
      document.documentElement.style.background = '#0a0a0b';
      window.addEventListener('resize', readWindow);
      window.visualViewport?.addEventListener('resize', readWindow);
      return () => {
        dim.remove();
        window.removeEventListener('resize', readWindow);
        window.visualViewport?.removeEventListener('resize', readWindow);
      };
    }
    return () => dim.remove();
  }, []);

  const applySosEffects = useCallback(async (effects: ReturnType<typeof reduceSos>['effects']) => {
    for (const effect of effects) {
      if (effect.type === 'speak') {
        await speakNow(effect.text, effect.urgent);
      }
      if (effect.type === 'start-beacon') {
        startSosBeacon();
      }
      if (effect.type === 'stop-beacon') {
        stopSosBeacon();
      }
      if (effect.type === 'dial') {
        await Linking.openURL(`tel:${effect.number}`).catch(() => undefined);
      }
      if (effect.type === 'open-sms') {
        try {
          const available = await SMS.isAvailableAsync();
          if (available) {
            await SMS.sendSMSAsync(effect.phone ? [effect.phone] : [], effect.body);
          } else {
            const url = effect.phone
              ? `sms:${effect.phone}?body=${encodeURIComponent(effect.body)}`
              : `sms:?body=${encodeURIComponent(effect.body)}`;
            await Linking.openURL(url);
          }
        } catch {
          await speakNow('I could not open a message sheet on this device.');
        }
      }
      if (effect.type === 'request-location') {
        const fix = await getCurrentFix();
        const next = fix.ok
          ? reduceSos(sosRef.current, {
              type: 'location-ready',
              address: fix.fix.address,
              mapsUrl: `https://maps.google.com/?q=${fix.fix.latitude},${fix.fix.longitude}`,
            })
          : reduceSos(sosRef.current, { type: 'location-denied' });
        sosRef.current = next.state;
        setSos(next.state);
        await applySosEffects(next.effects.filter((item) => item.type !== 'request-location'));
      }
      if (effect.type === 'listen-for-contact') {
        listenForUtterance();
      }
    }
  }, []);

  const runSos = useCallback(
    async (event: Parameters<typeof reduceSos>[1]) => {
      const next = reduceSos(sosRef.current, event);
      sosRef.current = next.state;
      setSos(next.state);
      if (next.state.contact) {
        AsyncStorage.setItem(CONTACT_KEY, JSON.stringify(next.state.contact)).catch(() => undefined);
      }
      await applySosEffects(next.effects);
    },
    [applySosEffects],
  );

  const startSosBeacon = () => {
    stopSosBeacon();
    beaconRef.current = startBeacon(Date.now());
    beaconTimer.current = setInterval(() => {
      const tick = tickBeacon(beaconRef.current, Date.now());
      beaconRef.current = tick.state;
      if (tick.shouldPulse) {
        void playCue('state-error');
        void playHapticPattern(QUADRANT_PATTERNS[8]);
      }
    }, 200);
  };

  const stopSosBeacon = () => {
    if (beaconTimer.current) clearInterval(beaconTimer.current);
    beaconTimer.current = null;
    beaconRef.current = stopBeacon();
  };

  const playSupportCues = (id: SixId) => {
    const info = sosRef.current.step === 'active' || sosRef.current.step === 'awaiting-contact'
      ? SOS_QUADRANTS[id]
      : LEARNING_QUADRANTS[id];
    void playCue(info.cue as CueId);
    const hapticId = Math.min(6, id) as 1 | 2 | 3 | 4 | 5 | 6;
    void playHapticPattern(QUADRANT_PATTERNS[hapticId]);
  };

  const playItemHaptic = (state: LessonState) => {
    const item = state.quiz?.played ?? state.item;
    if (!item) return;
    if (item.kind === 'letters') {
      void playHapticPattern(LETTER_PATTERNS[item.print as Letter]);
    } else if (item.kind === 'numbers') {
      void playHapticPattern(DIGIT_PATTERNS[item.print as '0']);
    } else {
      void playHapticPattern(encodeWord(item.print));
    }
  };

  const activateRole = async (role: SixRole) => {
    if (sosRef.current.step === 'active' || sosRef.current.step === 'awaiting-contact') {
      const sosRole = (
        Object.values(SOS_QUADRANTS).find((item) => {
          return (
            (role === 'letters' && item.role === 'call-911') ||
            (role === 'numbers' && item.role === 'call-contact') ||
            (role === 'phrases' && item.role === 'share-location') ||
            (role === 'repeat' && item.role === 'repeat') ||
            (role === 'yes' && item.role === 'cancel') ||
            (role === 'help' && item.role === 'help')
          );
        }) ?? SOS_QUADRANTS[6]
      ).role;
      if (sosRole === 'call-911') return runSos({ type: 'call-911' });
      if (sosRole === 'call-contact') return runSos({ type: 'call-contact' });
      if (sosRole === 'share-location') return runSos({ type: 'share-location' });
      if (sosRole === 'repeat') return runSos({ type: 'repeat' });
      if (sosRole === 'cancel') return runSos({ type: 'cancel' });
      return runSos({ type: 'help' });
    }

    let next = lessonRef.current;
    if (role === 'letters' || role === 'numbers' || role === 'phrases') {
      next = openTrack(next, role as Track);
    } else if (role === 'repeat') {
      next = repeat(next);
    } else if (role === 'yes') {
      next = answerYes(next);
    } else if (role === 'help') {
      next = { ...next, lastSpoken: helpSpeech(next, HELP_SPOKEN) };
    }
    lessonRef.current = next;
    setLesson(next);
    playItemHaptic(next);
    await speakNow(next.lastSpoken);
    listenForUtterance();
  };

  const clearHold = () => {
    if (holdTimer.current) {
      clearInterval(holdTimer.current);
      holdTimer.current = null;
    }
  };

  const beginHold = (now: number) => {
    clearHold();
    void runSos({ type: 'hold-start', now });
    const started = now;
    holdTimer.current = setInterval(() => {
      const t = Date.now();
      const progress = Math.min(1, (t - started) / SOS_HOLD_MS);
      if (progress >= 0.33 && progress < 0.66) void playCue('quadrant-6');
      if (progress >= 0.66 && progress < 1) void playCue('state-question');
      void runSos({ type: 'hold-tick', now: t });
      if (t - started >= SOS_HOLD_MS) clearHold();
    }, 200);
  };

  const handleTouchDown = async (id: SixId) => {
    recordTestHook({ lastQuadrant: id });
    const now = Date.now();
    const result = onTouchDown(touchRef.current, id, now);
    touchRef.current = result.state;
    playSupportCues(id);
    if (result.startHold) {
      beginHold(now);
    } else {
      clearHold();
      if (sosRef.current.step === 'holding') {
        void runSos({ type: 'hold-end', now });
      }
    }
    const sosMode = sosRef.current.step === 'active' || sosRef.current.step === 'awaiting-contact';
    const name = sosMode ? sosAnnouncement(id) : learningAnnouncement(id);
    // Speech first and immediately; replace anything still speaking.
    if (result.activate) {
      await speakNow(name);
      const role = (sosMode ? LEARNING_QUADRANTS[id].role : LEARNING_QUADRANTS[id].role) as SixRole;
      await activateRole(role);
    } else {
      void speakNow(name);
    }
  };

  const handleTouchUp = () => {
    if (sosRef.current.step === 'holding') {
      void runSos({ type: 'hold-end', now: Date.now() });
    }
    clearHold();
  };

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setLayoutSize({ width, height });
  };

  const hit = (event: GestureResponderEvent): SixId | null => {
    if (size.width <= 0 || size.height <= 0) return null;
    return quadrantAt(event.nativeEvent.locationX, event.nativeEvent.locationY, size.width, size.height);
  };

  const listenForUtterance = () => {
    void startListening({
      allowCloudStt: false,
      onResult: (transcript, isFinal) => {
        if (isFinal) void handleSpoken(transcript);
      },
      onError: () => undefined,
    });
  };

  const handleSpoken = async (raw: string) => {
    void stopListening();
    if (sosRef.current.step === 'awaiting-contact') {
      const phone = parseSpokenPhone(raw);
      if (phone) {
        await runSos({ type: 'contact-heard', phone });
        return;
      }
    }
    const command = parseSixCommand(raw);
    if (command.type === 'set-contact') {
      await runSos({ type: 'start-set-contact' });
      return;
    }
    if (command.type === 'cancel-sos') {
      await runSos({ type: 'cancel' });
      return;
    }
    if (command.type === 'call-911') {
      await runSos({ type: 'call-911' });
      return;
    }
    if (command.type === 'start-sos') {
      await runSos({ type: 'hold-start', now: Date.now() - SOS_HOLD_MS });
      await runSos({ type: 'hold-tick', now: Date.now() });
      return;
    }
    if (command.type === 'activate') {
      await activateRole(command.role);
      return;
    }
    if (command.type === 'no') {
      const next = answerNo(lessonRef.current);
      lessonRef.current = next;
      setLesson(next);
      playItemHaptic(next);
      await speakNow(next.lastSpoken);
      return;
    }
    if (command.type === 'next') {
      if (lessonRef.current.track) {
        const next = openTrack(lessonRef.current, lessonRef.current.track);
        lessonRef.current = next;
        setLesson(next);
        playItemHaptic(next);
        await speakNow(next.lastSpoken);
      }
      return;
    }
    if (command.type === 'where-am-i') {
      await activateRole('help');
    }
  };

  const sosMode = sos.step === 'active' || sos.step === 'awaiting-contact';
  const parentHandlers = screenReader
    ? {}
    : {
        onStartShouldSetResponder: () => true,
        onMoveShouldSetResponder: () => true,
        onResponderGrant: (event: GestureResponderEvent) => {
          const id = hit(event);
          if (id) void handleTouchDown(id);
        },
        onResponderRelease: () => handleTouchUp(),
        onResponderTerminate: () => handleTouchUp(),
      };

  return (
    <View
      testID="six-quadrant-layer"
      style={[
        styles.root,
        { width: size.width || '100%', height: size.height || '100%' },
      ]}
      onLayout={onLayout}
      {...parentHandlers}
    >
      <StatusBar hidden />
      {([1, 2, 3, 4, 5, 6] as SixId[]).map((id) => {
        const info = sosMode ? SOS_QUADRANTS[id] : LEARNING_QUADRANTS[id];
        const col = (id - 1) % 3;
        const row = Math.floor((id - 1) / 3);
        return (
          <View
            key={id}
            style={[
              styles.cell,
              {
                left: `${(col * 100) / 3}%`,
                top: `${(row * 100) / 2}%`,
                width: `${100 / 3}%`,
                height: '50%',
              },
            ]}
            pointerEvents={screenReader ? 'auto' : 'none'}
            accessible
            accessibilityRole="button"
            accessibilityLabel={`${info.name}, ${info.position}`}
            accessibilityHint={
              id === SOS_HOLD_QUADRANT && !sosMode
                ? 'Double tap to hear help. Hold for about two seconds for SOS.'
                : 'Double tap to activate.'
            }
            onAccessibilityTap={() => {
              void activateRole(LEARNING_QUADRANTS[id].role);
            }}
            onMagicTap={() => {
              if (id === SOS_HOLD_QUADRANT && !sosMode) {
                void runSos({ type: 'hold-start', now: Date.now() - SOS_HOLD_MS });
                void runSos({ type: 'hold-tick', now: Date.now() });
              }
            }}
            {...(screenReader
              ? {
                  onAccessibilityAction: ({ nativeEvent }: { nativeEvent: { actionName: string } }) => {
                    if (nativeEvent.actionName === 'activate') {
                      void activateRole(LEARNING_QUADRANTS[id].role);
                    }
                  },
                  accessibilityActions: [{ name: 'activate', label: 'Activate' }],
                }
              : {})}
          >
            <Text style={styles.label} accessibilityElementsHidden importantForAccessibility="no">
              {info.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    margin: 0,
    padding: 0,
    backgroundColor: colors.background,
    ...(Platform.OS === 'web'
      ? ({ position: 'fixed', inset: 0, width: '100%', height: '100dvh', maxHeight: '100dvh' } as object)
      : {}),
  },
  cell: {
    position: 'absolute',
    backgroundColor: colors.surface,
    borderColor: colors.silver,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.display,
    color: colors.text,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
});
