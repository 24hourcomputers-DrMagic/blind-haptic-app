import { describe, expect, it } from 'vitest';

import { matchContactBySpokenName } from './contacts';

const contacts = [
  { id: '1', name: 'Alex Rivera', email: 'alex@example.com' },
  { id: '2', name: 'Alex Kim', phone: '555-0100' },
  { id: '3', name: 'Jordan Lee', email: 'jordan@example.com' },
];

describe('spoken contact match', () => {
  it('matches a unique full name', () => {
    const result = matchContactBySpokenName('Jordan Lee', contacts);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.contact.id).toBe('3');
  });

  it('asks for a full name when two people share a first name', () => {
    const result = matchContactBySpokenName('Alex', contacts);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.candidates).toHaveLength(2);
  });
});
