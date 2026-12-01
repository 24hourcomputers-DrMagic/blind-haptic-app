import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { colors, typography } from '../theme';
import { motionDuration, useReduceMotion } from '../motion/reduceMotion';
import { playHapticPattern } from '../haptics/engine';
import { QUADRANT_PATTERNS } from '../haptics/mapping';
import { speak as speakRaw, unlockSpeechForGesture } from '../speech/speak';
import { startVoiceWatch, type WebSpeechSynth } from '../speech/webSpeech';
import { WEB_FULLSCREEN_CSS } from '../six/layerSize';
import { applyWebViewport } from '../six/webTouch';
import { BUTTON_BY_ID, type ButtonId, type CameraMode } from '../panel/buttons';
import { hitTest, layoutFor, type PanelLayout } from '../panel/layout';
import { MULTI_TAP_MS } from '../panel/buttons';
import {
  cameraIsActive,
  reduceApp,
  startAppState,
  type AppState,
  type Effect,
} from './machine';
import { classifyCameraError, closeCameraSession, idleCamera, startCameraSession, type CameraSession } from '../camera/session';
import { describeStats, downscaleSize, luminanceFromRgba, motionFromRgba, shouldAnnounce, startPolicy, warmthFromRgba, type DescriptionPolicy } from '../camera/describe';
import { spokenError } from '../platform/errors';
import { planWalk, announceFix, type LatLng } from '../navassist/flow';
import { announceOcr, parseEngineText } from '../ocr/readText';

declare global {
  interface Window {
    __HL?: Record<string, unknown>;
  }
}

function hook(partial: Record<string, unknown>): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  window.__HL = { ...(window.__HL ?? {}), ...partial };
}

async function speakNow(text: string, interrupt = true, urgent = false): Promise<void> {
  hook({ lastSpoken: text, caption: text });
  await speakRaw(text, { interrupt, rate: urgent ? 0.95 : 0.9 });
}

async function vibrate(pattern: 'tap' | 'urgent' | 'close'): Promise<void> {
  hook({ lastVibrate: pattern });
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(pattern === 'urgent' ? [40, 60, 80] : pattern === 'close' ? [30, 40, 30] : [25]);
  }
  const id = pattern === 'urgent' ? 6 : 1;
  await playHapticPattern(QUADRANT_PATTERNS[id as 1 | 6]);
}

export default function Shell() {
  const [windowSize, setWindowSize] = useState(() => ({ width: 390, height: 844 }));
  const [app, setApp] = useState(startAppState);
  const appRef = useRef(app);
  appRef.current = app;
  const [draft, setDraft] = useState('');
  const cameraRef = useRef<CameraSession>(idleCamera());
  const detectTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const policyRef = useRef<DescriptionPolicy>(startPolicy());
  const prevFrame = useRef<Uint8Array | null>(null);
  const reduceMotion = useReduceMotion();
  const layout = layoutFor(windowSize.width, windowSize.height, app.panelOpen);

  useEffect(() => {
    const read = () => {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const view = window.visualViewport;
        setWindowSize({
          width: Math.round(view?.width ?? window.innerWidth),
          height: Math.round(view?.height ?? window.innerHeight),
        });
        return;
      }
    };
    read();
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    applyWebViewport();
    if (!document.getElementById('haptic-letters-fullscreen')) {
      const style = document.createElement('style');
      style.id = 'haptic-letters-fullscreen';
      style.textContent = WEB_FULLSCREEN_CSS;
      document.head.appendChild(style);
    }
    mountMediaElements();
    const stopVoices = window.speechSynthesis
      ? startVoiceWatch(window.speechSynthesis as unknown as WebSpeechSynth)
      : () => undefined;
    window.addEventListener('resize', read);
    window.visualViewport?.addEventListener('resize', read);
    return () => {
      stopVoices();
      window.removeEventListener('resize', read);
      window.visualViewport?.removeEventListener('resize', read);
    };
  }, []);

  const stopDetection = useCallback(() => {
    if (detectTimer.current) clearInterval(detectTimer.current);
    detectTimer.current = null;
    prevFrame.current = null;
  }, []);

  const applyEffects = useCallback(
    async (effects: Effect[]) => {
      for (const effect of effects) {
        if (effect.type === 'stop-speech') {
          /* speak() interrupts itself when the next line runs */
        }
        if (effect.type === 'speak') {
          hook({ lastSpoken: effect.text });
          void speakNow(effect.text, effect.interrupt, effect.urgent);
        }
        if (effect.type === 'vibrate') await vibrate(effect.pattern);
        if (effect.type === 'stop-camera' || effect.type === 'stop-detection') {
          stopDetection();
          const closed = closeCameraSession(cameraRef.current);
          cameraRef.current = closed.session;
          hook({ tracksStopped: closed.stopped, cameraActive: false });
        }
        if (effect.type === 'start-camera') {
          await startWebCamera(effect.mode);
        }
        if (effect.type === 'start-ocr') {
          void runOcr();
        }
        if (effect.type === 'ask-destination') {
          void listenForDestination();
        }
        if (effect.type === 'start-route') {
          void runRoute(effect.destination);
        }
        if (effect.type === 'stop-route') {
          /* ticks cleared with state.guiding */
        }
        if (effect.type === 'take-photo') hook({ lastGesture: 'photo' });
        if (effect.type === 'toggle-record') hook({ lastGesture: 'record' });
      }
    },
    [stopDetection],
  );

  const dispatch = useCallback(
    (event: Parameters<typeof reduceApp>[1]) => {
      const result = reduceApp(appRef.current, event);
      appRef.current = result.state;
      setApp(result.state);
      hook({
        screen: result.state.screen,
        panelOpen: result.state.panelOpen,
        cameraMode: result.state.cameraMode,
        caption: result.state.caption,
        lastButton: event.type === 'press' ? event.id : appRef.current.gesture.lastId,
        lastHit: event.type,
        dispatch,
        getState: () => appRef.current,
      });
      void applyEffects(result.effects);
      return result.state;
    },
    [applyEffects],
  );

  async function startWebCamera(mode: CameraMode): Promise<void> {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      dispatch({ type: 'error', id: 'cameraUnavailable' });
      return;
    }
    hook({ cameraStart: Date.now() });
    const result = await startCameraSession(
      {
        start: async () => {
          try {
            const stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: { ideal: 'environment' } },
              audio: false,
            });
            return { ok: true, stream };
          } catch (error) {
            return { ok: false, error: classifyCameraError(error) };
          }
        },
      },
      mode,
      Date.now(),
    );
    if (result.error) {
      dispatch({ type: 'error', id: result.error });
      return;
    }
    cameraRef.current = result.session;
    hook({ cameraActive: true, cameraMode: mode });
    attachPreview(result.session.stream as unknown as MediaStream);
    beginDescribeLoop(mode);
  }

  function attachPreview(stream: MediaStream | null): void {
    if (Platform.OS !== 'web' || !stream) return;
    const video = document.getElementById('hl-camera') as HTMLVideoElement | null;
    if (video) {
      video.srcObject = stream;
      void video.play().catch(() => undefined);
    }
  }

  function beginDescribeLoop(mode: CameraMode): void {
    stopDetection();
    policyRef.current = startPolicy();
    const started = Date.now();
    let first = true;
    detectTimer.current = setInterval(() => {
      const t0 = Date.now();
      const stats = sampleFrame();
      const detectMs = Date.now() - t0;
      hook({ lastDetectMs: detectMs });
      if (!stats) return;
      const text = describeStats(stats, mode);
      const decision = shouldAnnounce(policyRef.current, text, Date.now());
      policyRef.current = { ...decision.policy, minIntervalMs: Math.max(800, detectMs > 200 ? 4000 : 2200) };
      if (decision.speak) {
        if (first) hook({ ttfDescriptionMs: Date.now() - started });
        first = false;
        void speakNow(text, true);
        setApp((current) => ({ ...current, caption: text }));
      }
    }, 700);
  }

  function sampleFrame(): { width: number; height: number; brightness: number; motion: number; warmth: number } | null {
    if (Platform.OS !== 'web') return null;
    const video = document.getElementById('hl-camera') as HTMLVideoElement | null;
    if (!video || video.readyState < 2) return null;
    const size = downscaleSize(video.videoWidth || 320, video.videoHeight || 240, 160);
    const canvas = document.getElementById('hl-frame') as HTMLCanvasElement | null;
    if (!canvas) return null;
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, size.width, size.height);
    const pixels = ctx.getImageData(0, 0, size.width, size.height).data;
    const brightness = luminanceFromRgba(pixels);
    const motion = motionFromRgba(pixels, prevFrame.current);
    const warmth = warmthFromRgba(pixels);
    prevFrame.current = new Uint8Array(pixels);
    return { width: size.width, height: size.height, brightness, motion, warmth };
  }

  async function runOcr(): Promise<void> {
    void speakNow('Loading the reader.', false);
    const video = typeof document !== 'undefined' ? (document.getElementById('hl-camera') as HTMLVideoElement | null) : null;
    try {
      const detector = (window as unknown as { TextDetector?: new () => { detect: (v: HTMLVideoElement) => Promise<{ rawValue?: string }[]> } }).TextDetector;
      if (detector && video) {
        const results = await new detector().detect(video);
        const text = results.map((item) => item.rawValue ?? '').join(' ');
        const parsed = parseEngineText(text);
        dispatch({ type: 'ocr-result', text: parsed.ok ? parsed.text : null });
        return;
      }
    } catch {
      dispatch({ type: 'error', id: 'detectorFailed' });
    }
    dispatch({ type: 'ocr-result', text: null });
  }

  async function listenForDestination(): Promise<void> {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      dispatch({ type: 'error', id: 'micUnavailable' });
      return;
    }
    const SR = (window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;
    if (!SR) {
      dispatch({ type: 'error', id: 'micUnavailable' });
      return;
    }
    try {
      const rec = new SR();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.onresult = (event: { results: { 0: { 0: { transcript: string } } } }) => {
        const text = event.results[0][0].transcript;
        dispatch({ type: 'destination-heard', text });
      };
      rec.onerror = () => dispatch({ type: 'error', id: 'micDenied' });
      rec.start();
    } catch {
      dispatch({ type: 'error', id: 'micUnavailable' });
    }
  }

  async function runRoute(destination: string): Promise<void> {
    const locate = await readLocation();
    if (!locate.ok) {
      dispatch({ type: 'error', id: locate.id });
      return;
    }
    const plan = await planWalk(destination, locate.location, geocodeNominatim, routeOsrm);
    void speakNow(plan.speech);
    setApp((current) => ({ ...current, caption: plan.speech }));
  }

  const onPointer = useCallback(
    (event: { nativeEvent?: { locationX?: number; locationY?: number; pageX?: number; pageY?: number }; clientX?: number; clientY?: number }) => {
      unlockSpeechForGesture();
      const x = event.nativeEvent?.pageX ?? event.clientX ?? event.nativeEvent?.locationX ?? 0;
      const y = event.nativeEvent?.pageY ?? event.clientY ?? event.nativeEvent?.locationY ?? 0;
      const hit = hitTest(layoutFor(appRef.current.panelOpen ? windowSize.width : windowSize.width, windowSize.height, appRef.current.panelOpen), x, y);
      hook({ lastHit: hit });
      if (hit.area === 'button') {
        dispatch({ type: 'press', id: hit.id, now: Date.now() });
        return;
      }
      if (hit.area === 'menu') {
        dispatch({ type: 'menu', now: Date.now() });
        return;
      }
      dispatch({ type: 'stage-tap', now: Date.now() });
      if (commitTimer.current) clearTimeout(commitTimer.current);
      commitTimer.current = setTimeout(() => {
        dispatch({ type: 'stage-commit', now: Date.now() });
      }, MULTI_TAP_MS);
    },
    [dispatch, windowSize.height, windowSize.width],
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const node = document.querySelector('[data-testid="app-shell"]');
    if (!node) return;
    const onDown = (event: Event) => {
      const pe = event as PointerEvent;
      if (event.type === 'touchstart' && typeof PointerEvent !== 'undefined') return;
      if (event.type === 'touchstart' || event.type === 'pointerdown') event.preventDefault();
      onPointer({ clientX: (pe as PointerEvent).clientX, clientY: (pe as PointerEvent).clientY });
    };
    const prevent = (event: Event) => event.preventDefault();
    const opts: AddEventListenerOptions = { capture: true, passive: false };
    node.addEventListener('pointerdown', onDown, opts);
    node.addEventListener('touchstart', onDown, opts);
    node.addEventListener('contextmenu', prevent, true);
    return () => {
      node.removeEventListener('pointerdown', onDown, opts);
      node.removeEventListener('touchstart', onDown, opts);
      node.removeEventListener('contextmenu', prevent, true);
    };
  }, [onPointer]);

  const transitionMs = motionDuration(reduceMotion, 240);
  const cameraOn = cameraIsActive(app);

  return (
    <View
      testID="app-shell"
      style={[
        styles.root,
        Platform.OS === 'web'
          ? ({ position: 'fixed', inset: 0, width: '100%', height: '100dvh', touchAction: 'none' } as object)
          : { width: windowSize.width, height: windowSize.height },
      ]}
      onStartShouldSetResponder={() => Platform.OS !== 'web'}
      onResponderGrant={(event: GestureResponderEvent) => onPointer(event)}
    >
      <StatusBar hidden />
      {layout.persistent.map((item) => renderButton(item.id, item.rect, app, true))}
      {renderRegion('menu', layout.menuTab, app.panelOpen ? 'Menu, close' : 'Menu, open', 'Menu')}
      {app.panelOpen
        ? layout.panelButtons.map((item) => renderButton(item.id, item.rect, app, false))
        : null}
      <View
        testID="stage"
        pointerEvents="none"
        style={[
          styles.stage,
          {
            left: layout.stage.x,
            top: layout.stage.y,
            width: layout.stage.width,
            height: layout.stage.height,
          },
        ]}
        accessibilityLabel="Main view"
      >
        {cameraOn ? (
          Platform.OS === 'web' ? (
            <View style={styles.cameraFill}>
              {/* HTML video is mounted via a sibling in index; a fallback label remains. */}
              <Text style={styles.stageHint} pointerEvents="none">
                Camera on
              </Text>
            </View>
          ) : (
            <Text style={styles.stageHint}>Camera on</Text>
          )
        ) : (
          <Text style={styles.stageHint} pointerEvents="none">
            {app.caption || 'Haptic Letters'}
          </Text>
        )}
        {app.screen === 'navigate-ask' || app.screen === 'navigate-confirm' ? (
          <View style={styles.form} pointerEvents="auto">
            <TextInput
              accessibilityLabel="Destination"
              placeholder="Type a destination"
              placeholderTextColor={colors.textMuted}
              value={draft}
              onChangeText={setDraft}
              style={styles.input}
              onSubmitEditing={() => {
                dispatch({ type: 'destination-typed', text: draft });
              }}
            />
            <Text
              accessibilityRole="button"
              accessibilityLabel="Confirm destination"
              style={styles.formButton}
              onPress={() => {
                if (app.screen === 'navigate-ask') dispatch({ type: 'destination-typed', text: draft });
                else dispatch({ type: 'confirm-destination' });
              }}
            >
              Confirm
            </Text>
            <Text accessibilityRole="button" accessibilityLabel="Cancel destination" style={styles.formButton} onPress={() => dispatch({ type: 'cancel-destination' })}>
              Cancel
            </Text>
          </View>
        ) : null}
      </View>
      {app.caption ? (
        <Text style={styles.caption} pointerEvents="none" accessibilityLiveRegion="assertive">
          {app.caption}
        </Text>
      ) : null}
      {Platform.OS === 'web' ? <WebMedia hidden={false} /> : null}
      <Text style={{ display: 'none' }}>{transitionMs}</Text>
    </View>
  );
}

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: { 0: { 0: { transcript: string } } } }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
};

function renderButton(id: ButtonId, rect: { x: number; y: number; width: number; height: number }, app: AppState, persistent: boolean) {
  const def = BUTTON_BY_ID[id];
  const active = (id === 'help' && app.speakingHelp) || (id === 'sos' && app.screen === 'sos') || (id === 'camera' && cameraIsActive(app));
  return (
    <View
      key={id}
      testID={`btn-${id}`}
      pointerEvents="none"
      style={[
        styles.button,
        persistent ? styles.persistent : styles.panelBtn,
        active ? styles.buttonActive : null,
        { left: rect.x, top: rect.y, width: rect.width, height: rect.height },
      ]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={def.name}
      accessibilityHint={def.secondPress ?? def.guideLine}
    >
      <Text style={styles.buttonLabel} pointerEvents="none">
        {def.label}
      </Text>
    </View>
  );
}

function renderRegion(id: string, rect: { x: number; y: number; width: number; height: number }, label: string, short: string) {
  return (
    <View
      key={id}
      testID={`btn-${id}`}
      pointerEvents="none"
      style={[styles.button, styles.menuTab, { left: rect.x, top: rect.y, width: rect.width, height: rect.height }]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={styles.tabLabel} pointerEvents="none">
        {short}
      </Text>
    </View>
  );
}

function WebMedia({ hidden }: { hidden: boolean }) {
  if (typeof document === 'undefined') return null;
  return (
    <View pointerEvents="none" style={hidden ? styles.mediaOff : styles.mediaOn} testID="web-media">
      <Text nativeID="hl-camera-label" style={styles.srOnly}>
        Camera preview
      </Text>
    </View>
  );
}

async function readLocation(): Promise<{ ok: true; location: LatLng } | { ok: false; id: 'geoDenied' | 'geoUnavailable' }> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return { ok: false, id: 'geoUnavailable' };
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ ok: true, location: { lat: pos.coords.latitude, lng: pos.coords.longitude } }),
      (err) => resolve({ ok: false, id: err.code === 1 ? 'geoDenied' : 'geoUnavailable' }),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 5000 },
    );
  });
}

async function geocodeNominatim(query: string) {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}&email=hello@theverybestcompany.com`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return { ok: false as const, reason: 'error' as const };
    const data = (await res.json()) as { display_name?: string; lat: string; lon: string }[];
    if (!data[0]) return { ok: false as const, reason: 'not-found' as const };
    return {
      ok: true as const,
      label: data[0].display_name ?? query,
      location: { lat: Number(data[0].lat), lng: Number(data[0].lon) },
    };
  } catch {
    return { ok: false as const, reason: 'offline' as const };
  }
}

async function routeOsrm(from: LatLng, to: LatLng) {
  try {
    const url = `https://router.project-osrm.org/route/v1/foot/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false&steps=true`;
    const res = await fetch(url);
    if (!res.ok) return { ok: false as const, reason: 'error' as const };
    const data = (await res.json()) as {
      routes?: { distance: number; duration: number; legs: { steps: { maneuver?: { instruction?: string }; distance: number; maneuver_type?: string; location?: [number, number] }[] }[] }[];
    };
    const route = data.routes?.[0];
    if (!route) return { ok: false as const, reason: 'error' as const };
    const steps = route.legs.flatMap((leg) =>
      leg.steps.map((step) => ({
        instruction: step.maneuver?.instruction ?? 'continue',
        distanceM: step.distance,
        location: { lat: step.location ? step.location[1] : to.lat, lng: step.location ? step.location[0] : to.lng },
      })),
    );
    return { ok: true as const, distanceM: route.distance, durationS: route.duration, steps };
  } catch {
    return { ok: false as const, reason: 'offline' as const };
  }
}


function mountMediaElements(): void {
  if (typeof document === 'undefined') return;
  if (!document.getElementById('hl-camera')) {
    const video = document.createElement('video');
    video.id = 'hl-camera';
    video.setAttribute('playsinline', 'true');
    video.setAttribute('muted', 'true');
    video.muted = true;
    video.autoplay = true;
    video.style.cssText = 'position:fixed;inset:auto 0 0 auto;width:28vw;max-width:240px;height:auto;z-index:1;pointer-events:none;opacity:0.9;';
    document.body.appendChild(video);
  }
  if (!document.getElementById('hl-frame')) {
    const canvas = document.createElement('canvas');
    canvas.id = 'hl-frame';
    canvas.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;';
    document.body.appendChild(canvas);
  }
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: colors.background,
    flex: 1,
  },
  button: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.silver,
    backgroundColor: colors.surface,
    paddingHorizontal: 6,
  },
  persistent: {
    backgroundColor: colors.surfaceRaised,
  },
  panelBtn: {},
  menuTab: {
    backgroundColor: colors.surfaceRaised,
  },
  buttonActive: {
    borderColor: colors.accent,
    borderWidth: 4,
    backgroundColor: colors.surfaceRaised,
  },
  buttonLabel: {
    ...typography.title,
    color: colors.text,
    textAlign: 'center',
  },
  tabLabel: {
    ...typography.subtitle,
    color: colors.text,
    textAlign: 'center',
  },
  stage: {
    position: 'absolute',
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  stageHint: {
    ...typography.body,
    color: colors.text,
    textAlign: 'center',
  },
  cameraFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  caption: {
    position: 'absolute',
    left: '6%',
    right: '6%',
    bottom: 12,
    ...typography.subtitle,
    color: colors.accentText,
    backgroundColor: colors.accent,
    textAlign: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    zIndex: 3,
  },
  form: { width: '100%', gap: 12, marginTop: 16 },
  input: {
    borderWidth: 2,
    borderColor: colors.focus,
    color: colors.text,
    padding: 16,
    fontSize: 20,
    minHeight: 56,
  },
  formButton: {
    ...typography.title,
    color: colors.accentText,
    backgroundColor: colors.accent,
    textAlign: 'center',
    padding: 16,
    minHeight: 56,
  },
  mediaOn: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  mediaOff: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  srOnly: { position: 'absolute', width: 1, height: 1, overflow: 'hidden' },
});
