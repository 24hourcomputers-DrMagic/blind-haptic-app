import { StatusBar } from 'expo-status-bar';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as MailComposer from 'expo-mail-composer';
import * as SMS from 'expo-sms';
import * as Contacts from 'expo-contacts';

import { PersistentNav, type NavAction } from './src/components/PersistentNav';
import { QuadrantGrid, type QuadrantCell } from './src/components/QuadrantGrid';
import { TypedCommandBar } from './src/components/TypedCommandBar';
import { ReadingScreen } from './src/screens/ReadingScreen';
import { helpFor, screenAnnouncement } from './src/screens/announcements';
import { goBack, goHome, pushRoute } from './src/app/navigation';
import {
  LETTER_GROUPS,
  answerNo,
  answerYes,
  getGroup,
  groupAnnouncement,
  nextQuestion,
  skipQuestion,
  startSession,
  type LessonSession,
} from './src/lessons/alphabet';
import { NUMBER_GROUPS, createNumberQuestion, getNumberGroup } from './src/lessons/numbers';
import { PHRASE_GROUPS, createPhraseQuestion, getPhraseGroup } from './src/lessons/phrases';
import {
  addTime,
  bumpRate,
  dashboardSummary,
  defaultProgress,
  recordAnswer,
  type ProgressState,
} from './src/lessons/progress';
import { loadProgress, loadVisionApiKey, saveProgress } from './src/lessons/progressStore';
import { playCue } from './src/sounds/playCue';
import { playHapticPattern } from './src/haptics/engine';
import { LETTER_PATTERNS, QUADRANT_PATTERNS } from './src/haptics/mapping';
import { DIGIT_PATTERNS } from './src/haptics/numbers';
import { encodeWord } from './src/haptics/mapping';
import { checkGateAnswer, makeMathGate, type MathGateQuestion } from './src/parent/gate';
import { getPlatformFeatures } from './src/platform/PlatformFeatures';
import { parseVoiceCommand, type VoiceCommand } from './src/voice/commands';
import { spokenIntervalLabel } from './src/location/intervals';
import { FIND_MY_PHONE_LIMITS, startBeacon, stopBeacon } from './src/findphone/beacon';
import { setReducedHaptics } from './src/haptics/engine';
import { getCurrentFix } from './src/location/getFix';
import {
  createLocationScheduler,
  tickPeriodicLocation,
  type SpeechPriority,
} from './src/location/scheduler';
import { setSpeechSettings, speak, stopSpeaking } from './src/speech/speak';
import { getListenAvailability, startListening, stopListening } from './src/speech/listen';
import {
  canAttachPhoto,
  reduceDescription,
  startDescription,
  type DescriptionState,
} from './src/photo/descriptionFlow';
import { createOfflineDescriber, createOnlineDescriber } from './src/photo/describer';
import {
  buildReadback,
  canSend,
  messageBodyWithAltText,
  reduceSend,
  shouldDispatchSend,
  startCompose,
  type Recipient,
  type SendState,
} from './src/compose/sendGate';
import { matchContactBySpokenName, type ContactRecord } from './src/compose/contacts';
import { colors, spacing, touchMin } from './src/theme';
import type { Letter, QuadrantIndex, Route, TrackId } from './src/types';

const features = getPlatformFeatures(Platform.OS);

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [history, setHistory] = useState<Route[]>([]);
  const [progress, setProgress] = useState<ProgressState>(defaultProgress());
  const [announcement, setAnnouncement] = useState('');
  const [lesson, setLesson] = useState<LessonSession | null>(null);
  const [gate, setGate] = useState<MathGateQuestion | null>(null);
  const [tutorialIndex, setTutorialIndex] = useState(0);
  const [compose, setCompose] = useState<SendState | null>(null);
  const [photoFlow, setPhotoFlow] = useState<DescriptionState>(startDescription());
  const [listenNote, setListenNote] = useState('');
  const lastAnnouncement = useRef('');
  const sessionStartedAt = useRef(Date.now());
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const speechPriorityRef = useRef<SpeechPriority | null>(null);
  const locationSchedulerRef = useRef(createLocationScheduler(progress.locationInterval ?? 'off'));

  useEffect(() => {
    loadProgress().then((loaded) => {
      setProgress(loaded);
      setSpeechSettings({
        enabled: loaded.speechEnabled,
        rate: loaded.speechRate,
        voiceIdentifier: loaded.voiceIdentifier,
      });
    });
  }, []);

  useEffect(() => {
    saveProgress(progress).catch(() => undefined);
    setSpeechSettings({
      enabled: progress.speechEnabled,
      rate: progress.speechRate,
      voiceIdentifier: progress.voiceIdentifier,
    });
    setReducedHaptics(progress.reducedHaptics ?? false);
  }, [progress]);

  useEffect(() => {
    locationSchedulerRef.current = {
      ...locationSchedulerRef.current,
      intervalId: progress.locationInterval ?? 'off',
    };
    if ((progress.locationInterval ?? 'off') === 'off') {
      return;
    }
    let cancelled = false;
    const id = setInterval(() => {
      void (async () => {
        if (cancelled) return;
        const result = await getCurrentFix();
        if (!result.ok || cancelled) return;
        const next = tickPeriodicLocation(
          locationSchedulerRef.current,
          result.fix,
          Date.now(),
          speechPriorityRef.current,
        );
        locationSchedulerRef.current = next.state;
        if (next.phrase) {
          await announce(next.phrase, undefined, 'location');
        }
      })();
    }, 5000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [progress.locationInterval]);

  const announce = async (text: string, cue?: Parameters<typeof playCue>[0], priority: SpeechPriority = 'general') => {
    lastAnnouncement.current = text;
    setAnnouncement(text);
    speechPriorityRef.current = priority;
    if (cue) {
      await playCue(cue);
    }
    await speak(text);
    speechPriorityRef.current = null;
  };

  const navigate = (next: Route, introCue?: Parameters<typeof playCue>[0]) => {
    stopSpeaking();
    const pushed = pushRoute(route, history, next);
    setHistory(pushed.history);
    setRoute(pushed.route);
    sessionStartedAt.current = Date.now();
    const text = screenAnnouncement(pushed.route);
    void announce(text, introCue);
  };

  useEffect(() => {
    const text = screenAnnouncement({ name: 'home' });
    void announce(text, 'state-welcome');
    // First-run home announcement only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goTo = (next: Route, cue?: Parameters<typeof playCue>[0]) => {
    if (route.name === 'question' && lesson) {
      const elapsed = Date.now() - sessionStartedAt.current;
      setProgress((current) => addTime(current, lesson.groupId ? 'letters' : 'letters', elapsed));
    }
    navigate(next, cue);
  };

  const handleNav = (action: NavAction) => {
    if (action === 'home') {
      void playCue('action-home');
      goTo(goHome(), 'action-home');
      return;
    }
    if (action === 'back') {
      void playCue('action-back');
      const result = goBack(history);
      setHistory(result.history);
      setRoute(result.route);
      void announce(screenAnnouncement(result.route), 'action-back');
      return;
    }
    if (action === 'repeat') {
      void playCue('action-repeat');
      void announce(lastAnnouncement.current || screenAnnouncement(route));
      return;
    }
    void playCue('action-hint');
    void announce(helpFor(route));
  };

  const openGroup = (groupId: string) => {
    const group = getGroup(groupId);
    if (!group) return;
    goTo({ name: 'group', groupId }, `quadrant-${group.quadrant}`);
  };

  const startQuiz = (track: TrackId, groupId: string) => {
    if (track === 'letters') {
      setLesson(startSession(groupId, Math.random));
    } else {
      setLesson(null);
    }
    goTo({ name: 'question', track, groupId }, 'state-question');
    if (track === 'letters') {
      const session = startSession(groupId, Math.random);
      setLesson(session);
      const q = session.current;
      if (q) {
        setTimeout(() => {
          void playHapticPattern(LETTER_PATTERNS[q.playedLetter]);
          void announce(q.spokenPrompt, 'state-question');
        }, 400);
      }
    }
    if (track === 'numbers') {
      const group = getNumberGroup(groupId);
      if (group) {
        const q = createNumberQuestion(group, Math.random);
        setTimeout(() => {
          void playHapticPattern(DIGIT_PATTERNS[q.playedDigit]);
          void announce(q.spokenPrompt, 'state-question');
        }, 400);
        setLesson({
          groupId,
          current: {
            id: q.id,
            groupId,
            playedLetter: q.playedDigit as unknown as Letter,
            promptLetter: q.promptDigit as unknown as Letter,
            isYes: q.isYes,
            spokenPrompt: q.spokenPrompt,
          },
          asked: 0,
          correct: 0,
          incorrect: 0,
          skipped: 0,
          recentPromptKeys: [],
          mastered: false,
        });
      }
    }
    if (track === 'phrases') {
      const group = getPhraseGroup(groupId);
      if (group) {
        const q = createPhraseQuestion(group, Math.random);
        setTimeout(() => {
          void playHapticPattern(encodeWord(q.played.text));
          void announce(q.spokenPrompt, 'state-question');
        }, 400);
        setLesson({
          groupId,
          current: {
            id: q.id,
            groupId,
            playedLetter: 'A',
            promptLetter: 'A',
            isYes: q.isYes,
            spokenPrompt: q.spokenPrompt,
          },
          asked: 0,
          correct: 0,
          incorrect: 0,
          skipped: 0,
          recentPromptKeys: [],
          mastered: false,
        });
      }
    }
  };

  const handleAnswer = (saidYes: boolean) => {
    if (!lesson) {
      void announce('There is no question yet.');
      return;
    }
    const result = saidYes ? answerYes(lesson) : answerNo(lesson);
    setLesson(result.session);
    const track: TrackId =
      route.name === 'question' ? route.track : 'letters';
    setProgress((current) =>
      recordAnswer(
        current,
        track,
        result.correct ? 'correct' : 'incorrect',
        result.session.mastered ? result.session.groupId : undefined,
      ),
    );
    void playCue(result.correct ? 'state-correct' : 'state-incorrect');
    void playHapticPattern(
      result.correct
        ? { id: 'ok', label: 'ok', description: '', pulses: LETTER_PATTERNS.E.pulses }
        : { id: 'no', label: 'no', description: '', pulses: LETTER_PATTERNS.T.pulses },
    );
    void announce(result.spoken, result.correct ? 'state-correct' : 'state-incorrect');
  };

  const handleNext = () => {
    if (!lesson) return;
    const next = nextQuestion(lesson, Math.random);
    setLesson(next);
    void playCue('action-next');
    if (next.current) {
      const letter = next.current.playedLetter;
      void playHapticPattern(LETTER_PATTERNS[letter] ?? LETTER_PATTERNS.A);
      void announce(next.current.spokenPrompt, 'state-question');
    }
  };

  const handleSkip = () => {
    if (!lesson) return;
    const result = skipQuestion(lesson, Math.random);
    setLesson(result.session);
    const track: TrackId = route.name === 'question' ? route.track : 'letters';
    setProgress((current) => recordAnswer(current, track, 'skipped'));
    void playCue('action-skip');
    if (result.session.current) {
      void playHapticPattern(LETTER_PATTERNS[result.session.current.playedLetter] ?? LETTER_PATTERNS.A);
    }
    void announce(`${result.spoken} ${result.session.current?.spokenPrompt ?? ''}`, 'action-skip');
  };

  const openParent = (next: 'dashboard' | 'settings') => {
    setGate(makeMathGate(Math.random));
    goTo({ name: 'parent-gate', next }, 'state-question');
    setTimeout(() => {
      const question = makeMathGate(Math.random);
      setGate(question);
      void announce(question.spoken);
    }, 300);
  };

  const tryDispatchSend = async (state: SendState) => {
    if (!shouldDispatchSend(state) || !state.draft.recipient) return;
    const recipient = state.draft.recipient;
    const body = messageBodyWithAltText(state.draft);
    try {
      if (recipient.channel === 'email') {
        const available = await MailComposer.isAvailableAsync();
        if (!available) {
          const failed = reduceSend(state, { type: 'send-failed' });
          setCompose(failed);
          await announce('Email is not available on this device. Say yes to try again, or no to cancel.');
          return;
        }
        await MailComposer.composeAsync({
          recipients: [recipient.address],
          subject: 'Message from Haptic Letters',
          body,
        });
      } else {
        const available = await SMS.isAvailableAsync();
        if (!available) {
          const failed = reduceSend(state, { type: 'send-failed' });
          setCompose(failed);
          await announce('Text messaging is not available on this device. Say yes to try again, or no to cancel.');
          return;
        }
        await SMS.sendSMSAsync([recipient.address], body);
      }
      const sent = reduceSend(state, { type: 'send-succeeded' });
      setCompose(sent);
      await announce('The system compose sheet opened with your confirmed message. The operating system may still ask you to press send.', 'state-complete');
    } catch {
      const failed = reduceSend(state, { type: 'send-failed' });
      setCompose(failed);
      await announce('Sending failed. Say yes to try again, or no to cancel.', 'state-error');
    }
  };

  const attachPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      await announce('Photo library permission was not granted. You can skip the photo, or allow access in settings.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) {
      await announce('No photo was selected. Say skip to continue without a photo, or yes to try again.');
      return;
    }
    const uri = result.assets[0].uri;
    let state = reduceDescription(startDescription(), { type: 'choose', uri });
    if (progress.onlineVisionConsent && progress.visionEndpoint) {
      state = reduceDescription(state, { type: 'request-online' });
      setPhotoFlow(state);
      if (state.step === 'privacy-warning') {
        await announce(state.spoken);
      }
      return;
    }
    state = reduceDescription(state, { type: 'request-offline' });
    setPhotoFlow(state);
    await announce('Please describe this photo by voice. Photos stay on the device unless you later agree to an online describer.');
  };

  const continueOnlineDescribe = async () => {
    if (photoFlow.step !== 'privacy-warning') return;
    let state = reduceDescription(photoFlow, { type: 'yes' });
    setPhotoFlow(state);
    const describer = createOnlineDescriber({
      endpoint: progress.visionEndpoint,
      getApiKey: loadVisionApiKey,
    });
    if (state.step !== 'describing') return;
    const uri = state.uri;
    const result = await describer.describe(uri);
    if (result.ok) {
      state = reduceDescription(state, {
        type: 'described',
        text: result.text,
        mode: 'online',
        leftDevice: result.leftDevice,
      });
    } else {
      state = reduceDescription(state, { type: 'describe-failed', reason: result.reason });
    }
    setPhotoFlow(state);
    if (state.step === 'review') {
      await announce(state.spoken);
    } else {
      await announce(result.ok ? 'Description ready.' : `${result.reason} Please describe the photo by voice.`);
    }
  };

  const confirmPhotoAndResumeCompose = (photoState: DescriptionState) => {
    if (!canAttachPhoto(photoState) || photoState.step !== 'confirmed' || !compose) return;
    const next = reduceSend(compose, { type: 'set-photo', photo: photoState.draft });
    setCompose(next);
    if (next.step === 'readback' || next.step === 'awaiting-confirm') {
      const confirmedWait =
        next.step === 'readback'
          ? { step: 'awaiting-confirm' as const, draft: next.draft, spoken: next.spoken }
          : next;
      setCompose(confirmedWait);
      void announce(confirmedWait.spoken);
    }
  };

  const handleCommand = async (raw: string) => {
    const command = parseVoiceCommand(raw);

    if (command.type === 'home') return handleNav('home');
    if (command.type === 'back') return handleNav('back');
    if (command.type === 'repeat') return handleNav('repeat');
    if (command.type === 'help') return handleNav('help');
    if (command.type === 'cancel' && route.name !== 'compose') return handleNav('back');

    if (command.type === 'faster') {
      setProgress((current) => bumpRate(current, 'faster'));
      await announce('Speaking faster.');
      return;
    }
    if (command.type === 'slower') {
      setProgress((current) => bumpRate(current, 'slower'));
      await announce('Speaking slower.');
      return;
    }
    if (command.type === 'speech-on') {
      setProgress((current) => ({ ...current, speechEnabled: true }));
      await announce('Speech is on.');
      return;
    }
    if (command.type === 'speech-off') {
      setProgress((current) => ({ ...current, speechEnabled: false }));
      return;
    }

    if (route.name === 'parent-gate' && gate) {
      if (command.type === 'unknown' || command.type === 'yes' || command.type === 'no') {
        const rawAnswer = command.type === 'unknown' ? command.raw : raw;
        if (checkGateAnswer(gate, rawAnswer)) {
          await playCue('state-correct');
          const dest = route.next === 'dashboard' ? { name: 'parent-dashboard' as const } : { name: 'settings' as const };
          goTo(dest, 'state-correct');
          if (dest.name === 'parent-dashboard') {
            setTimeout(() => void announce(dashboardSummary(progressRef.current)), 500);
          }
          return;
        }
        await playCue('state-incorrect');
        await announce('That is not the answer. Please try again. ' + gate.spoken);
        return;
      }
    }

    if (route.name === 'parent-dashboard' && (command.type === 'unknown' && /summary|progress/.test(command.raw.toLowerCase()) || command.type === 'hint')) {
      await announce(dashboardSummary(progress));
      return;
    }

    if (route.name === 'compose' && compose) {
      await handleComposeCommand(command, raw);
      return;
    }

    if (command.type === 'compose') return goTo({ name: 'compose' }, 'state-welcome');
    if (command.type === 'tutorial') return goTo({ name: 'tutorial' }, 'state-welcome');
    if (command.type === 'read-mode') return goTo({ name: 'reading' });
    if (command.type === 'numbers') return goTo({ name: 'numbers' });
    if (command.type === 'phrases') return goTo({ name: 'phrases' });
    if (command.type === 'letters' || command.type === 'menu' && route.name === 'home') {
      if (command.type === 'letters') return goTo(goHome(), 'action-home');
    }
    if (command.type === 'menu') return goTo({ name: 'menu' });
    if (command.type === 'settings') return goTo({ name: 'settings' });
    if (command.type === 'parent') return openParent('dashboard');
    if (command.type === 'group') return openGroup(command.groupId);
    if (command.type === 'quadrant') return activateQuadrant(command.index);
    if (command.type === 'letter') {
      const letter = command.letter as Letter;
      const group = LETTER_GROUPS.find((item) => item.letters.includes(letter));
      if (group) openGroup(group.id);
      return;
    }

    if (route.name === 'question') {
      if (command.type === 'yes') return handleAnswer(true);
      if (command.type === 'no') return handleAnswer(false);
      if (command.type === 'next') return handleNext();
      if (command.type === 'skip') return handleSkip();
      if (command.type === 'hint' && lesson?.current) {
        void playHapticPattern(LETTER_PATTERNS[lesson.current.playedLetter]);
        await announce('Here is the pattern again. ' + lesson.current.spokenPrompt, 'action-hint');
        return;
      }
    }

    if (route.name === 'tutorial' && (command.type === 'next' || command.type === 'yes')) {
      const nextIndex = Math.min(7, tutorialIndex + 1);
      setTutorialIndex(nextIndex);
      const group = LETTER_GROUPS[nextIndex];
      await playCue(`quadrant-${group.quadrant}`);
      await playHapticPattern(QUADRANT_PATTERNS[group.quadrant]);
      await announce(groupAnnouncement(group));
      return;
    }

    if (command.type === 'set-location-interval') {
      setProgress((current) => ({ ...current, locationInterval: command.interval }));
      await announce(spokenIntervalLabel(command.interval) + ' I will not interrupt emergency, hazard, or direction announcements. Location is spoken aloud only on this device, and is not shared. Headphones are safer in public.');
      return;
    }
    if (command.type === 'find-phone') {
      await announce('Playing a find-my-phone beacon. Say stop find my phone when you have it. ' + FIND_MY_PHONE_LIMITS, 'state-error');
      startBeacon(Date.now());
      for (let i = 0; i < 4; i += 1) {
        await playCue('state-error');
      }
      return;
    }
    if (command.type === 'stop-find-phone') {
      stopBeacon();
      await announce('Beacon stopped.');
      return;
    }
    if (command.type === 'where-am-i') {
      const result = await getCurrentFix();
      if (!result.ok) {
        await announce(result.reason);
        return;
      }
      await announce(`You are at ${result.fix.address}.`);
      return;
    }
    if (command.type === 'unknown') {
      await announce(`I did not understand ${command.raw}. Say help to hear the commands.`);
    }
  };

  const handleComposeCommand = async (command: VoiceCommand, raw: string) => {
    if (!compose) {
      const started = startCompose();
      setCompose(started);
      await announce('Who should I send this to? Say a contact name, an email address, or a phone number.');
      return;
    }
    if (command.type === 'cancel' || command.type === 'no' && compose.step === 'awaiting-confirm') {
      setCompose(reduceSend(compose, { type: 'cancel' }));
      await announce('Cancelled. Nothing was sent.', 'action-no');
      goTo(goHome(), 'action-home');
      return;
    }
    if (compose.step === 'awaiting-confirm' && command.type === 'yes') {
      const sending = reduceSend(compose, { type: 'yes' });
      setCompose(sending);
      if (shouldDispatchSend(sending)) {
        await tryDispatchSend(sending);
      } else {
        await announce('I need a recipient and a message before I can send.');
      }
      return;
    }
    if (compose.step === 'photo-optional') {
      if (command.type === 'yes') {
        await attachPhoto();
        return;
      }
      if (command.type === 'no' || command.type === 'skip') {
        const next = reduceSend(compose, { type: 'skip-photo' });
        const awaiting = { step: 'awaiting-confirm' as const, draft: next.draft, spoken: next.step === 'readback' ? next.spoken : buildReadback(next.draft) };
        setCompose(awaiting);
        await announce(awaiting.spoken);
        return;
      }
    }
    if (photoFlow.step === 'privacy-warning' && command.type === 'yes') {
      await continueOnlineDescribe();
      return;
    }
    if (photoFlow.step === 'privacy-warning' && (command.type === 'offline' || command.type === 'no' || command.type === 'dictate')) {
      const next = reduceDescription(photoFlow, { type: 'request-offline' });
      setPhotoFlow(next);
      await announce('Please describe this photo by voice. It will stay on the device.');
      return;
    }
    if (photoFlow.step === 'review') {
      const next = reduceDescription(photoFlow, { type: command.type === 'yes' ? 'yes' : command.type === 'edit' || command.type === 'dictate' || command.type === 'no' ? 'dictate' : 'yes' });
      if (command.type === 'yes') {
        const confirmed = reduceDescription(photoFlow, { type: 'yes' });
        setPhotoFlow(confirmed);
        confirmPhotoAndResumeCompose(confirmed);
        return;
      }
      if (command.type === 'no' || command.type === 'edit' || command.type === 'dictate') {
        setPhotoFlow(reduceDescription(photoFlow, { type: 'dictate' }));
        await announce('Say the new description.');
        return;
      }
      void next;
    }
    if (photoFlow.step === 'dictating' && command.type === 'unknown') {
      const next = reduceDescription(photoFlow, { type: 'dictated', text: command.raw });
      setPhotoFlow(next);
      if (next.step === 'review') await announce(next.spoken);
      return;
    }
    if (compose.step === 'recipient') {
      if (command.type === 'unknown' || command.type === 'letter') {
        const spoken = command.type === 'unknown' ? command.raw : command.letter;
        await resolveRecipient(spoken);
      }
      return;
    }
    if (compose.step === 'body' && command.type === 'unknown') {
      const next = reduceSend(compose, { type: 'set-body', body: command.raw });
      setCompose(next);
      await announce('Do you want to attach a photo? Say yes or no.');
      return;
    }
    if (command.type === 'edit') {
      const next = reduceSend(compose, { type: 'edit' });
      setCompose(next);
      await announce('Say the new message.');
    }
  };

  const resolveRecipient = async (spoken: string) => {
    const email = spoken.match(/[^@\s]+@[^@\s]+\.[^@\s]+/);
    const phone = spoken.replace(/[^\d+]/g, '');
    if (email) {
      const recipient: Recipient = { name: email[0], address: email[0], channel: 'email' };
      const next = reduceSend(compose ?? startCompose(), { type: 'set-recipient', recipient });
      setCompose(next);
      await announce(`Recipient ${recipient.name}. Please say your message.`);
      return;
    }
    if (phone.length >= 7) {
      const recipient: Recipient = { name: phone, address: phone, channel: 'sms' };
      const next = reduceSend(compose ?? startCompose(), { type: 'set-recipient', recipient });
      setCompose(next);
      await announce(`Recipient ${recipient.name}. Please say your message.`);
      return;
    }
    try {
      const permission = await Contacts.requestPermissionsAsync();
      if (permission.granted) {
        const book = await Contacts.getContactsAsync({ fields: [Contacts.Fields.Emails, Contacts.Fields.PhoneNumbers], pageSize: 200 });
        const records: ContactRecord[] = book.data.map((contact, index) => ({
          id: contact.id ?? String(index),
          name: contact.name ?? 'Unnamed',
          email: contact.emails?.[0]?.email,
          phone: contact.phoneNumbers?.[0]?.number,
        }));
        const match = matchContactBySpokenName(spoken, records);
        if (match.ok) {
          const address = match.contact.email ?? match.contact.phone;
          if (!address) {
            await announce(`I found ${match.contact.name}, but there is no email or phone on that contact.`);
            return;
          }
          const recipient: Recipient = {
            name: match.contact.name,
            address,
            channel: match.contact.email ? 'email' : 'sms',
          };
          const next = reduceSend(compose ?? startCompose(), { type: 'set-recipient', recipient });
          setCompose(next);
          await announce(`Recipient ${recipient.name}. Please say your message.`);
          return;
        }
        await announce(match.reason);
        return;
      }
    } catch {
      // contacts may be unavailable
    }
    await announce('I could not look up contacts. Please say an email address or a phone number.');
  };

  const activateQuadrant = (index: QuadrantIndex) => {
    const cell = cells.find((item) => item.index === index);
    cell?.onActivate();
  };

  const letterCells = (): QuadrantCell[] =>
    LETTER_GROUPS.map((group) => ({
      index: group.quadrant,
      title: group.letters.join(' '),
      textureLabel: group.textureLabel,
      positionLabel: group.positionLabel,
      cue: `quadrant-${group.quadrant}` as const,
      spoken: groupAnnouncement(group),
      onActivate: () => openGroup(group.id),
    }));

  const groupCells = (groupId: string): QuadrantCell[] => {
    const group = getGroup(groupId);
    if (!group) return [];
    const letterCells: QuadrantCell[] = group.letters.map((letter, i) => ({
      index: (i + 1) as QuadrantIndex,
      title: letter,
      textureLabel: group.textureLabel,
      positionLabel: `quadrant ${i + 1}`,
      cue: (`quadrant-${i + 1}` as QuadrantCell['cue']),
      spoken: `Letter ${letter}. Double tap to hear and feel it.`,
      onActivate: () => {
        void playHapticPattern(LETTER_PATTERNS[letter]);
        void announce(`Letter ${letter}.`);
      },
    }));
    const actions: QuadrantCell[] = [
      {
        index: 5,
        title: 'Back',
        textureLabel: 'bumpy',
        positionLabel: 'bottom left, quadrant five',
        cue: 'action-back',
        spoken: 'Back',
        onActivate: () => handleNav('back'),
      },
      {
        index: 6,
        title: 'Repeat',
        textureLabel: 'woven',
        positionLabel: 'bottom, second from the left, quadrant six',
        cue: 'action-repeat',
        spoken: 'Repeat',
        onActivate: () => handleNav('repeat'),
      },
      {
        index: 7,
        title: 'Quiz',
        textureLabel: 'sandy',
        positionLabel: 'bottom, second from the right, quadrant seven',
        cue: 'state-question',
        spoken: 'Start a yes or no quiz for this group',
        onActivate: () => startQuiz('letters', groupId),
      },
      {
        index: 8,
        title: 'Reading',
        textureLabel: 'ribbed',
        positionLabel: 'bottom right, quadrant eight',
        cue: 'quadrant-8',
        spoken: 'Large text reading mode',
        onActivate: () => goTo({ name: 'reading' }),
      },
    ];
    return [...letterCells, ...actions];
  };

  const questionCells = (): QuadrantCell[] => [
    { index: 1, title: 'Yes', textureLabel: 'smooth', positionLabel: 'top left, quadrant one', cue: 'action-yes', spoken: 'Yes', onActivate: () => handleAnswer(true) },
    { index: 2, title: 'No', textureLabel: 'ridged', positionLabel: 'top, second from the left, quadrant two', cue: 'action-no', spoken: 'No', onActivate: () => handleAnswer(false) },
    { index: 3, title: 'Next', textureLabel: 'dotted', positionLabel: 'top, second from the right, quadrant three', cue: 'action-next', spoken: 'Next question', onActivate: () => handleNext() },
    { index: 4, title: 'Skip', textureLabel: 'grooved', positionLabel: 'top right, quadrant four', cue: 'action-skip', spoken: 'Skip this question', onActivate: () => handleSkip() },
    { index: 5, title: 'Repeat', textureLabel: 'bumpy', positionLabel: 'bottom left, quadrant five', cue: 'action-repeat', spoken: 'Repeat the question', onActivate: () => handleNav('repeat') },
    { index: 6, title: 'Hint', textureLabel: 'woven', positionLabel: 'bottom, second from the left, quadrant six', cue: 'action-hint', spoken: 'Play the pattern again', onActivate: () => lesson?.current && playHapticPattern(LETTER_PATTERNS[lesson.current.playedLetter]) },
    { index: 7, title: 'Reading', textureLabel: 'sandy', positionLabel: 'bottom, second from the right, quadrant seven', cue: 'quadrant-7', spoken: 'Reading mode', onActivate: () => goTo({ name: 'reading' }) },
    { index: 8, title: 'Back', textureLabel: 'ribbed', positionLabel: 'bottom right, quadrant eight', cue: 'action-back', spoken: 'Back', onActivate: () => handleNav('back') },
  ];

  const menuCells = (): QuadrantCell[] => [
    { index: 1, title: 'Tutorial', textureLabel: 'smooth', positionLabel: 'top left, quadrant one', cue: 'quadrant-1', spoken: 'Tutorial', onActivate: () => goTo({ name: 'tutorial' }, 'state-welcome') },
    { index: 2, title: 'Compose', textureLabel: 'ridged', positionLabel: 'top, second from the left, quadrant two', cue: 'quadrant-2', spoken: 'Compose a message', onActivate: () => { setCompose(startCompose()); goTo({ name: 'compose' }); setTimeout(() => void announce('Who should I send this to? Say a contact name, an email address, or a phone number.'), 400); } },
    { index: 3, title: 'Settings', textureLabel: 'dotted', positionLabel: 'top, second from the right, quadrant three', cue: 'quadrant-3', spoken: 'Settings', onActivate: () => goTo({ name: 'settings' }) },
    { index: 4, title: 'Parent', textureLabel: 'grooved', positionLabel: 'top right, quadrant four', cue: 'quadrant-4', spoken: 'Parent dashboard', onActivate: () => openParent('dashboard') },
    { index: 5, title: 'Help', textureLabel: 'bumpy', positionLabel: 'bottom left, quadrant five', cue: 'quadrant-5', spoken: 'Help', onActivate: () => goTo({ name: 'help' }) },
    { index: 6, title: 'Reading', textureLabel: 'woven', positionLabel: 'bottom, second from the left, quadrant six', cue: 'quadrant-6', spoken: 'Reading mode', onActivate: () => goTo({ name: 'reading' }) },
    { index: 7, title: 'Numbers', textureLabel: 'sandy', positionLabel: 'bottom, second from the right, quadrant seven', cue: 'quadrant-7', spoken: 'Number lessons', onActivate: () => goTo({ name: 'numbers' }) },
    { index: 8, title: 'Phrases', textureLabel: 'ribbed', positionLabel: 'bottom right, quadrant eight', cue: 'quadrant-8', spoken: 'Phrase lessons', onActivate: () => goTo({ name: 'phrases' }) },
  ];

  const numberCells = (): QuadrantCell[] => [
    ...NUMBER_GROUPS.map((group) => ({
      index: group.quadrant,
      title: group.digits.join(' '),
      textureLabel: group.textureLabel,
      positionLabel: group.positionLabel,
      cue: `quadrant-${group.quadrant}` as const,
      spoken: `${group.positionLabel}, ${group.textureLabel}, ${group.spokenName}`,
      onActivate: () => startQuiz('numbers', group.id),
    })),
    { index: 5, title: 'Back', textureLabel: 'bumpy', positionLabel: 'bottom left, quadrant five', cue: 'action-back', spoken: 'Back', onActivate: () => handleNav('back') },
    { index: 6, title: 'Help', textureLabel: 'woven', positionLabel: 'bottom, second from the left, quadrant six', cue: 'action-hint', spoken: 'Help', onActivate: () => handleNav('help') },
    { index: 7, title: 'Reading', textureLabel: 'sandy', positionLabel: 'bottom, second from the right, quadrant seven', cue: 'quadrant-7', spoken: 'Reading', onActivate: () => goTo({ name: 'reading' }) },
    { index: 8, title: 'Home', textureLabel: 'ribbed', positionLabel: 'bottom right, quadrant eight', cue: 'action-home', spoken: 'Home', onActivate: () => handleNav('home') },
  ];

  const phraseCells = (): QuadrantCell[] => [
    ...PHRASE_GROUPS.map((group) => ({
      index: group.quadrant,
      title: group.spokenName,
      textureLabel: group.textureLabel,
      positionLabel: group.positionLabel,
      cue: `quadrant-${group.quadrant}` as const,
      spoken: `${group.positionLabel}, ${group.textureLabel}, ${group.spokenName}`,
      onActivate: () => startQuiz('phrases', group.id),
    })),
    { index: 5, title: 'Back', textureLabel: 'bumpy', positionLabel: 'bottom left, quadrant five', cue: 'action-back', spoken: 'Back', onActivate: () => handleNav('back') },
    { index: 6, title: 'Help', textureLabel: 'woven', positionLabel: 'bottom, second from the left, quadrant six', cue: 'action-hint', spoken: 'Help', onActivate: () => handleNav('help') },
    { index: 7, title: 'Reading', textureLabel: 'sandy', positionLabel: 'bottom, second from the right, quadrant seven', cue: 'quadrant-7', spoken: 'Reading', onActivate: () => goTo({ name: 'reading' }) },
    { index: 8, title: 'Home', textureLabel: 'ribbed', positionLabel: 'bottom right, quadrant eight', cue: 'action-home', spoken: 'Home', onActivate: () => handleNav('home') },
  ];

  const settingsCells = (): QuadrantCell[] => [
    { index: 1, title: 'Faster', textureLabel: 'smooth', positionLabel: 'top left, quadrant one', cue: 'quadrant-1', spoken: 'Speak faster', onActivate: () => handleCommand('faster') },
    { index: 2, title: 'Slower', textureLabel: 'ridged', positionLabel: 'top, second from the left, quadrant two', cue: 'quadrant-2', spoken: 'Speak slower', onActivate: () => handleCommand('slower') },
    { index: 3, title: 'Speech on', textureLabel: 'dotted', positionLabel: 'top, second from the right, quadrant three', cue: 'quadrant-3', spoken: 'Speech on', onActivate: () => handleCommand('speech on') },
    { index: 4, title: 'Speech off', textureLabel: 'grooved', positionLabel: 'top right, quadrant four', cue: 'quadrant-4', spoken: 'Speech off', onActivate: () => handleCommand('speech off') },
    {
      index: 5,
      title: 'Messages',
      textureLabel: 'bumpy',
      positionLabel: 'bottom left, quadrant five',
      cue: 'quadrant-5',
      spoken: 'Incoming message read-aloud settings',
      onActivate: () => {
        void announce(features.incomingMessageGuidance);
      },
    },
    {
      index: 6,
      title: 'Offline',
      textureLabel: 'woven',
      positionLabel: 'bottom, second from the left, quadrant six',
      cue: 'quadrant-6',
      spoken: 'Offline information',
      onActivate: () => {
        void announce('Lessons, sounds, haptics, and progress work without a network. Speech recognition works offline only with a development build and a downloaded language pack. Cloud speech and online photo description are off by default.');
      },
    },
    { index: 7, title: 'Parent', textureLabel: 'sandy', positionLabel: 'bottom, second from the right, quadrant seven', cue: 'quadrant-7', spoken: 'Parent settings', onActivate: () => openParent('settings') },
    { index: 8, title: 'Help', textureLabel: 'ribbed', positionLabel: 'bottom right, quadrant eight', cue: 'action-hint', spoken: 'Help', onActivate: () => handleNav('help') },
  ];

  let cells: QuadrantCell[] = letterCells();
  if (route.name === 'group') cells = groupCells(route.groupId);
  else if (route.name === 'question') cells = questionCells();
  else if (route.name === 'menu' || route.name === 'help') cells = menuCells();
  else if (route.name === 'numbers') cells = numberCells();
  else if (route.name === 'phrases') cells = phraseCells();
  else if (route.name === 'settings' || route.name === 'parent-dashboard') cells = settingsCells();
  else if (route.name === 'tutorial') {
    cells = letterCells().map((cell) => ({
      ...cell,
      onActivate: () => {
        const group = LETTER_GROUPS[cell.index - 1];
        setTutorialIndex(cell.index - 1);
        void playHapticPattern(QUADRANT_PATTERNS[cell.index]);
        void announce(groupAnnouncement(group));
      },
    }));
  } else if (route.name === 'home') {
    cells = letterCells();
  }

  const showGrid = route.name !== 'reading' && route.name !== 'compose' && route.name !== 'parent-gate';
  const title = announcement || 'Haptic Letters';

  useEffect(() => {
    getListenAvailability().then((info) => {
      if (!info.available) {
        setListenNote(info.reason ?? '');
      } else {
        setListenNote('Listening is available in a development or production build. After an announcement, say a command, or type one.');
      }
    });
  }, []);

  const onListen = () => {
    void startListening({
      allowCloudStt: progress.allowCloudStt,
      onResult: (transcript, isFinal) => {
        if (isFinal) void handleCommand(transcript);
      },
      onError: (message) => {
        setListenNote(message);
      },
    });
  };

  return (
    <ErrorBoundary>
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text
          style={styles.status}
          accessibilityRole="summary"
          accessibilityLiveRegion="polite"
        >
          {title}
        </Text>
        {listenNote ? (
          <Text style={styles.meta} accessibilityLabel={listenNote}>
            {listenNote}
          </Text>
        ) : null}
      </View>
      <View style={styles.main}>
        {route.name === 'reading' ? (
          <ReadingScreen speechEnabled={progress.speechEnabled} />
        ) : route.name === 'compose' ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle} accessibilityRole="header">
              Compose
            </Text>
            <Text style={styles.panelBody}>
              {compose?.step === 'awaiting-confirm'
                ? compose.spoken
                : announcement}
            </Text>
            <Text style={styles.meta}>
              Nothing is sent until you say yes after the read-back. The operating system may still show its own send button.
            </Text>
          </View>
        ) : route.name === 'parent-gate' ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle} accessibilityRole="header">
              Parent gate
            </Text>
            <Text style={styles.panelBody}>{gate?.spoken ?? 'Answer the math question.'}</Text>
          </View>
        ) : (
          <QuadrantGrid cells={cells} />
        )}
      </View>
      <PersistentNav onAction={handleNav} />
      <TypedCommandBar onSubmit={(text) => void handleCommand(text)} />
      <View style={styles.listenRow}>
        <Text
          onPress={() => {
            void playCue('state-listen-start');
            onListen();
          }}
          style={styles.listen}
          accessibilityRole="button"
          accessibilityLabel="Start listening"
          accessibilityHint="Listens for one spoken command"
        >
          Listen
        </Text>
        <Text
          onPress={() => {
            void stopListening();
            void playCue('state-listen-stop');
          }}
          style={styles.listen}
          accessibilityRole="button"
          accessibilityLabel="Stop listening"
        >
          Stop
        </Text>
      </View>
    </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: Platform.OS === 'android' ? 28 : 48,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    minHeight: touchMin,
    justifyContent: 'center',
  },
  status: {
    color: colors.text,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  },
  meta: {
    color: colors.textMuted,
    fontSize: 16,
    marginTop: 6,
  },
  main: {
    flex: 1,
  },
  panel: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'center',
    gap: spacing.md,
  },
  panelTitle: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '700',
  },
  panelBody: {
    color: colors.text,
    fontSize: 22,
    lineHeight: 32,
  },
  listenRow: {
    flexDirection: 'row',
    borderTopColor: colors.border,
    borderTopWidth: 1,
    backgroundColor: colors.surface,
  },
  listen: {
    flex: 1,
    minHeight: touchMin,
    color: colors.accentText,
    backgroundColor: colors.accent,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 20,
    fontWeight: '700',
    paddingVertical: 16,
    borderRightWidth: 1,
    borderRightColor: colors.background,
  },
});
