import { describe, expect, it } from 'vitest';

import { goBack, goHome, pushRoute } from './navigation';

describe('navigation stack', () => {
  it('returns home from an empty history', () => {
    expect(goBack([]).route).toEqual(goHome());
  });

  it('pops the previous route', () => {
    const first = pushRoute({ name: 'home' }, [], { name: 'menu' });
    const second = pushRoute(first.route, first.history, { name: 'help' });
    const back = goBack(second.history);
    expect(back.route).toEqual({ name: 'menu' });
  });
});
