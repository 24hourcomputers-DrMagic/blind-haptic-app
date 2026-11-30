export type ContactRecord = {
  id: string;
  name: string;
  email?: string;
  phone?: string;
};

export type MatchResult =
  | { ok: true; contact: ContactRecord; confidence: 'exact' | 'unique-partial' }
  | { ok: false; reason: string; candidates: ContactRecord[] };

export function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

export function matchContactBySpokenName(
  spoken: string,
  contacts: ContactRecord[],
): MatchResult {
  const query = normalizeName(spoken);
  if (!query) {
    return { ok: false, reason: 'I did not hear a name. Please say the contact name again.', candidates: [] };
  }
  const exact = contacts.filter((contact) => normalizeName(contact.name) === query);
  if (exact.length === 1) {
    return { ok: true, contact: exact[0], confidence: 'exact' };
  }
  if (exact.length > 1) {
    return {
      ok: false,
      reason: `I found more than one contact named ${spoken}. Please say the full name.`,
      candidates: exact,
    };
  }
  const partial = contacts.filter((contact) => {
    const name = normalizeName(contact.name);
    return name.includes(query) || query.includes(name);
  });
  if (partial.length === 1) {
    return { ok: true, contact: partial[0], confidence: 'unique-partial' };
  }
  if (partial.length > 1) {
    const names = partial.slice(0, 5).map((contact) => contact.name).join(', ');
    return {
      ok: false,
      reason: `I found several matches: ${names}. Please say the full name.`,
      candidates: partial,
    };
  }
  return {
    ok: false,
    reason: `I could not find a contact named ${spoken}. You can spell the name, or say an email address or phone number.`,
    candidates: [],
  };
}
