# Accessibility audit and navigation map

Audit date: 30 November 2026 (America/Vancouver). Target: a clean, uncluttered voice-first UI that is easy for blind children and adults, on both iOS and Android.

## Checklist applied to every screen

| Criterion | Standard | Result |
| --- | --- | --- |
| Voice guidance | Every screen announces itself; every action confirms | Pass — `screenAnnouncement()` plus confirmations on quiz answers, navigation, compose, and settings |
| Persistent commands | help / repeat / back / home everywhere, by voice, type, or on-screen buttons | Pass — `PersistentNav` on every screen, same grammar in `parseVoiceCommand` |
| Large touch targets | Minimum 48–60 dp | Pass — `touchMin` is 56. Quadrants split the remaining screen. Persistent nav, Listen/Stop, and reading words all use a 56 dp minimum |
| Quadrants fill the screen | Main area is the 2×4 keyboard | Pass — header is a short live-region announcement; the grid uses `flex: 1` |
| Minimal steps | Fewest possible moves to a lesson or a message | Pass — home opens a letter group in one double tap; quiz is one more double tap; compose is a spoken flow with a single yes to send |
| Consistent navigation | Same gestures and commands on every screen | Pass — slide to explore, double tap to activate, persistent command set |
| High contrast | WCAG AAA where text or chrome is visible | Pass for body and muted text, accent-on-background, and Listen button labels (see ratios below) |
| Screen reader | Correct roles and labels, including Braille-display mediated text | Pass — buttons use `accessibilityRole`, full spoken labels, and hints. Grade 1 mapping is available; displays are driven by the OS screen reader, not a custom driver |
| Don't block on sight | All features have a spoken path | Pass — typed fallback exists when STT is missing |

## Contrast ratios (WCAG 2.2)

Measured against the shipped palette in `src/theme.ts`.

| Pair | Ratio | AAA normal (7:1) | AAA large (4.5:1) |
| --- | --- | --- | --- |
| Text `#e8eaed` on background `#0a0a0b` | 16.42:1 | Yes | Yes |
| Muted text `#c5cad1` on `#0a0a0b` | 12.01:1 | Yes | Yes |
| Accent `#2ec4b6` on `#0a0a0b` | 9.13:1 | Yes | Yes |
| Accent label `#032422` on accent `#2ec4b6` | 7.57:1 | Yes | Yes |
| Danger `#ff8a8a` on `#0a0a0b` | 8.72:1 | Yes | Yes |

No small text uses a sub-AAA color pair. The UI is dark and uncluttered: near-black surfaces, silver type, teal only for accents and the Listen control.

## Navigation map

Persistent on every screen: **Help**, **Repeat**, **Back**, **Home**, plus a typed command bar and Listen / Stop.

```
Home (8 letter groups)
├─ Tutorial (walk the eight quadrants)
├─ Letter group (letters + Back / Repeat / Quiz / Reading)
│  └─ Question (Yes / No / Next / Skip / Repeat / Hint / Reading / Back)
├─ Numbers (0–4, 5–9, then the same quiz pattern)
├─ Phrases (greetings, courtesy, needs, then the same quiz pattern)
├─ Reading mode (large-text finger reading)
├─ Menu
│  ├─ Compose (recipient → body → optional photo → read-back → yes to send)
│  ├─ Settings (rate, speech on/off, incoming-message info, offline info)
│  ├─ Parent gate → Parent dashboard (local progress only)
│  └─ Help
└─ Help (same destinations as Menu, plus a spoken overview)
```

Spoken shortcuts from anywhere: `home`, `back`, `help`, `repeat`, `tutorial`, `reading`, `numbers`, `phrases`, `compose`, `settings`, `parent`, `letters`, quadrant names, textures, and letter groups.

## Screen-by-screen notes

- **Home:** Announces the 2×4 layout, spatial hints (left/right in headphones), and the command set. Quadrants are the only primary targets.
- **Tutorial:** Next (or a double tap) walks each quadrant with sound, haptic, position, and texture.
- **Group / quiz / numbers / phrases:** Action quadrants stay in consistent slots (back, repeat, quiz or reading) so muscle memory carries over.
- **Reading:** Oversized words, haptic word signatures as the primary channel, optional speech. Persistent nav remains.
- **Compose:** Fully spoken. Photo descriptions are confirmed before attach. Send is blocked until an explicit yes after read-back.
- **Parent gate / dashboard:** Math gate first. Dashboard speaks streaks, time, and accuracy. Data never leaves the device.
- **Settings:** Incoming-message path is honest per platform (Android permission + consent, iOS Announce Notifications guidance).

## Remaining limits (not treated as audit failures)

These are platform or product limits documented in the README, not missed labels:

- Speech recognition and the Android notification reader need a dev or production build.
- iOS cannot let this app read SMS or iMessage.
- iOS haptics only approximate Morse timings.
- Spatial audio is stereo, not HRTF.
- Refreshable Braille is mediated by VoiceOver or TalkBack.
