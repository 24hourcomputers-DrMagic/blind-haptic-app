import type { LocationIntervalId } from '../location/intervals';
import type { TrackId } from '../types';

export type TrackStats = {
  asked: number;
  correct: number;
  incorrect: number;
  skipped: number;
  masteredIds: string[];
  timeSpentMs: number;
};

export type ProgressState = {
  tracks: Record<TrackId, TrackStats>;
  streakDays: number;
  lastActiveDate: string | null;
  totalTimeMs: number;
  tutorialComplete: boolean;
  speechEnabled: boolean;
  speechRate: number;
  voiceIdentifier: string | null;
  allowCloudStt: boolean;
  messageReadAloudConsent: boolean;
  onlineVisionConsent: boolean;
  visionEndpoint: string;
  locationInterval: LocationIntervalId;
  backgroundLocationConsent: boolean;
  reducedHaptics: boolean;
};

export function emptyTrack(): TrackStats {
  return {
    asked: 0,
    correct: 0,
    incorrect: 0,
    skipped: 0,
    masteredIds: [],
    timeSpentMs: 0,
  };
}

export function defaultProgress(): ProgressState {
  return {
    tracks: {
      letters: emptyTrack(),
      numbers: emptyTrack(),
      phrases: emptyTrack(),
    },
    streakDays: 0,
    lastActiveDate: null,
    totalTimeMs: 0,
    tutorialComplete: false,
    speechEnabled: true,
    speechRate: 0.9,
    voiceIdentifier: null,
    allowCloudStt: false,
    messageReadAloudConsent: false,
    onlineVisionConsent: false,
    visionEndpoint: '',
    locationInterval: 'off',
    backgroundLocationConsent: false,
    reducedHaptics: false,
  };
}

export function accuracy(stats: TrackStats): number {
  if (stats.asked === 0) return 0;
  return stats.correct / stats.asked;
}

export function todayStamp(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function previousStamp(stamp: string): string {
  const [year, month, day] = stamp.split('-').map((part) => Number(part));
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - 1);
  return todayStamp(date);
}

export function applyActivity(state: ProgressState, now: Date = new Date()): ProgressState {
  const today = todayStamp(now);
  if (state.lastActiveDate === today) {
    return state;
  }
  if (state.lastActiveDate && state.lastActiveDate === previousStamp(today)) {
    return { ...state, lastActiveDate: today, streakDays: state.streakDays + 1 };
  }
  return { ...state, lastActiveDate: today, streakDays: 1 };
}

export function recordAnswer(
  state: ProgressState,
  track: TrackId,
  result: 'correct' | 'incorrect' | 'skipped',
  masteredId?: string,
): ProgressState {
  const next = applyActivity(state);
  const stats = { ...next.tracks[track] };
  if (result !== 'skipped') {
    stats.asked += 1;
  }
  if (result === 'correct') stats.correct += 1;
  if (result === 'incorrect') stats.incorrect += 1;
  if (result === 'skipped') stats.skipped += 1;
  if (masteredId && !stats.masteredIds.includes(masteredId)) {
    stats.masteredIds = [...stats.masteredIds, masteredId];
  }
  return {
    ...next,
    tracks: { ...next.tracks, [track]: stats },
  };
}

export function addTime(state: ProgressState, track: TrackId, ms: number): ProgressState {
  const stats = { ...state.tracks[track], timeSpentMs: state.tracks[track].timeSpentMs + ms };
  return {
    ...state,
    totalTimeMs: state.totalTimeMs + ms,
    tracks: { ...state.tracks, [track]: stats },
  };
}

export function clampRate(rate: number): number {
  return Math.max(0.5, Math.min(1.4, Math.round(rate * 20) / 20));
}

export function bumpRate(state: ProgressState, direction: 'faster' | 'slower'): ProgressState {
  const delta = direction === 'faster' ? 0.1 : -0.1;
  return { ...state, speechRate: clampRate(state.speechRate + delta) };
}

export function dashboardSummary(state: ProgressState): string {
  const parts = (['letters', 'numbers', 'phrases'] as TrackId[]).map((track) => {
    const stats = state.tracks[track];
    const pct = stats.asked === 0 ? 0 : Math.round(accuracy(stats) * 100);
    const minutes = Math.round(stats.timeSpentMs / 60000);
    return `${track}: ${stats.correct} correct of ${stats.asked}, ${pct} percent accuracy, ${minutes} minutes, ${stats.masteredIds.length} groups mastered`;
  });
  return `Streak ${state.streakDays} day${state.streakDays === 1 ? '' : 's'}. ${parts.join('. ')}.`;
}
