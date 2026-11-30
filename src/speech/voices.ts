export type VoiceSettings = {
  enabled: boolean;
  rate: number;
  voiceIdentifier: string | null;
};

export type InstalledVoice = {
  identifier: string;
  name: string;
  language: string;
};

export function pickVoice(
  voices: InstalledVoice[],
  preferredId: string | null,
  languagePrefix = 'en',
): InstalledVoice | null {
  if (preferredId) {
    const preferred = voices.find((voice) => voice.identifier === preferredId);
    if (preferred) return preferred;
  }
  const english = voices.filter((voice) =>
    voice.language.toLowerCase().startsWith(languagePrefix),
  );
  return english[0] ?? voices[0] ?? null;
}

export function matchVoiceBySpokenName(
  spoken: string,
  voices: InstalledVoice[],
): InstalledVoice | null {
  const query = spoken.toLowerCase().trim();
  if (!query) return null;
  const exact = voices.find((voice) => voice.name.toLowerCase() === query);
  if (exact) return exact;
  const partial = voices.filter((voice) => voice.name.toLowerCase().includes(query));
  return partial.length === 1 ? partial[0] : null;
}
