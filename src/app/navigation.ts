import type { Route } from '../types';

export function goHome(): Route {
  return { name: 'home' };
}

export function goBack(history: Route[]): { route: Route; history: Route[] } {
  if (history.length === 0) {
    return { route: goHome(), history: [] };
  }
  const nextHistory = history.slice(0, -1);
  const route = history[history.length - 1] ?? goHome();
  return { route, history: nextHistory };
}

export function pushRoute(current: Route, history: Route[], next: Route): { route: Route; history: Route[] } {
  if (current.name === next.name && JSON.stringify(current) === JSON.stringify(next)) {
    return { route: current, history };
  }
  return { route: next, history: [...history, current] };
}
