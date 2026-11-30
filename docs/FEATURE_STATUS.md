# Feature status

Honest status as of the 30 November 2026 production polish pass. Status keys:

- **Implemented and tested** — present in the shared TypeScript core with unit tests.
- **Implemented, needs device testing** — wired in the app, but not verified on a physical iPhone or Android device in this pass.
- **Stub or mock** — interface, settings, or sample data exist; a real backend, model, or native engine is missing.
- **Platform-limited** — behavior differs on iOS vs Android, or one platform cannot do it.

| Feature | Status | Notes |
| --- | --- | --- |
| Eight-quadrant keyboard | Implemented, needs device testing | 2×4 home keyboard, explore-on-touch, double-tap, spoken position + texture labels. Unit tests cover groups and commands. |
| Alphabet / numbers / phrases lessons | Implemented and tested | Progressive yes/no quizzes, next/skip, local progress. Curriculum covers A–Z and 0–9. |
| Haptics | Implemented and tested | Central Morse map for letters and digits, quadrant patterns, word signatures. Android timings are richer; iOS is an impact approximation. Reduced-haptics setting is implemented (skips vibration). |
| Pitch / spatial audio | Implemented and tested | Distinct earcons; quadrant cues are stereo-panned (not HRTF). Headphones work best. |
| Tutorial | Implemented, needs device testing | Spoken walkthrough of the eight quadrants. |
| Streaks | Implemented and tested | Local streak, accuracy, and time in the progress engine. |
| SOS | Implemented and tested (logic); needs device testing | Hold-to-activate or voice SOS, cancel window, location message, no silent send, “call 911” step in the state machine. Composer handoff needs a device. |
| Compass / GPS | Stub or mock | Location read-out and “where am I” are implemented. A full talking compass + turn-by-turn router UI is not finished in the shell. |
| Journal | Stub or mock | Route exists; a full dictate/read/edit journal UI is not finished. |
| Daily check-in | Stub or mock | Route exists; encouraging recap + parent-controlled local notification is not finished. |
| Eyes-closed navigation | Implemented, needs device testing | Every screen has a spoken intro; persistent Help / Repeat / Back / Home; typed fallback. See also `docs/ACCESSIBILITY.md`. |
| Message read-aloud (voice / speed) | Platform-limited; needs device testing | Android: Notification Listener module + consent, SMS packages only, needs a dev/production build. iOS: cannot read SMS/iMessage; in-app guidance for Announce Notifications / Siri. Speech rate/voice settings exist. |
| Voice-to-email / SMS compose | Implemented and tested (gate); needs device testing | Spoken compose, contact match, explicit “say yes to send,” then the OS composer. No silent send on either platform. |
| Photo description | Implemented and tested (flow); stub for on-device vision | Confirm/edit state machine is tested. Online describer is a configurable endpoint (no keys in git). On-device vision is not bundled; voice dictation is the offline path. |
| Location intervals | Implemented and tested | Off / 30s / 60s / 2m / 5m / 10m, voice commands, de-dupe (“still at…”), pauses for urgent speech. Foreground only by default. Background “always” location needs explicit consent and is documented, not shipped as the default. |
| 2FA voice auth | Stub or mock | Not implemented as a complete auth service in this pass (no passphrase + hashed PIN + SecureStore flow shipped). Parent-gate math remains the in-app gate. |
| Marketplace of lessons | Stub or mock | A typed lesson-pack schema, validator, checksum, and bundled pack exist. There is **no live marketplace backend**, no moderation dashboard, and no creator accounts. |
| HD / production polish | Implemented, needs device testing | Design tokens, high-contrast AAA palette, error boundary, structured logger silenced in production, persistent large targets. Store icon/splash are still placeholders. Native performance was not measured on a device. `expo-av` is used for earcons (RN Directory marks it unmaintained). |
| Wake word | Stub or mock | Settings interface, sensitivity, consent notes, and platform limits are documented. **No on-device keyword engine is bundled.** Porcupine / openWakeWord / Vosk would need a license or model and a dev build. iOS cannot listen in the background; Android would need a foreground service. |
| Offline Braille lesson packs | Implemented and tested (starter pack) | Bundled starter pack (Grade 1 letters, numbers, punctuation, Grade 2 starter contractions) validates and verifies a SHA-256 checksum offline. Parent-gated download of extra packs is not connected to a live store. |
| Find my phone | Implemented, needs device testing | **Added in this pass.** Voice commands “find my phone” / “help me find my phone” play an in-app beacon (tones + speech). A mock ring service and OS guidance for Apple Find My and Google Find Hub are included. **Limits:** the in-app beacon works only while the app is open. It cannot ring a phone that is off, offline, or force-closed. There is no live push backend. |
| Braille display support | Implemented and tested (mapping); platform-limited | Grade 1 mapping with tests; accessibility labels carry print text so VoiceOver/TalkBack can drive a display. No direct display driver. |
| Spatial audio | Implemented and tested | Stereo pan + elevation-by-brightness, documented limits. |
| Parent dashboard | Implemented, needs device testing | Math gate + local streak/accuracy/time summary. Data stays on device. |
| Offline mode | Implemented, needs device testing | Lessons, earcons, haptics, progress, and the starter Braille pack work offline. STT needs a dev build and a language pack. Cloud STT and online vision are off by default. |
| Camera navigation | Stub or mock (pipeline logic tested if present) | Prioritizer, cooldown, and phrasing exist in `src/perception`. **No real on-device detector model is shipped.** Online vision would be an optional endpoint. This is an assistive aid only and must not replace a cane, guide dog, or O&M training. Needs a camera permission and a device to trial even a stub preview. |

## What still needs the caller

Device testing on iOS and Android production builds; Apple/Google developer accounts and listing assets (see `docs/RELEASE.md`); optional vision/wake-word/push providers with keys stored off git; legal review of children’s privacy if listing in a kids category.
