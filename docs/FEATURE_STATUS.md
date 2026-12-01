# Feature status

The **shipping UI is only six quadrants on one screen**. Status below is for that app, as of the six-quadrant redesign plus the web Android-tap and speech fix. Older multi-screen work is archived and is not in the runtime path (`archive/`).

| Feature | Status | Notes |
| --- | --- | --- |
| Six-quadrant keyboard (full screen) | Implemented and tested | 2×3 grid fills the display. Hit-map tests cover several sizes, edges, and corners. No menus or extra screens. |
| Immediate speech on touch | Implemented and tested (logic + web helpers); needs a real device to judge TTS | First touch always speaks the name; in-flight speech is cancelled. Second tap activates. On the web demo, speech uses the browser `speechSynthesis` API synchronously inside the same tap (Android Chrome requires a user gesture, often loads voices late, and can stall after `cancel()` unless `resume()` is called). Playwright mobile emulation can check that `speak()` is called; real Android-Chrome audio was not verified from this environment. |
| Web demo taps (including Android Chrome) | Implemented and tested in mobile browser emulation; not verified on a physical Android phone | A previous live build dropped all tap handlers after mount because react-native-web's `AccessibilityInfo.isScreenReaderEnabled()` always returns `true`. The board now always uses direct touch on the web (pointer/touch listeners, `touch-action: none`, a viewport of `maximum-scale=1, user-scalable=no` so pinch-zoom cannot steal taps). A short on-screen caption and highlight show what was just spoken; they do not take over any of the hit area (`pointer-events: none`). |
| Alphabet / numbers / phrases lessons | Implemented and tested | Live entirely inside the six quadrants. Yes answers a quiz or goes to the next item; say “no” for no. |
| Haptics + pitch cues | Implemented, needs device testing | Per-quadrant earcon and haptic on touch; letter/number/phrase patterns when learning. |
| Repeat / Help / Where am I | Implemented and tested | Help explains the six squares and the current item. |
| Spoken answers (STT) | Implemented, needs device testing | No extra screen. Needs a dev/production build and mic permission; may not work in Expo Go or every browser. |
| SOS (long-press Help) | Implemented and tested (logic); needs device testing | 2s hold, “keep holding for SOS,” then the same six squares become Call 911, Call contact, Share location, Repeat, Cancel, Help. Beacon + vibration until cancel. Contact by voice. Location via OS message sheet. Unit tests cover hold, activate, cancel, 911, no-contact fallback, location fallback. |
| Eight-quadrant / menus / settings / tutorial / dashboard | Removed from UI | Previous app saved under `archive/legacy-eight-quadrant/`. |
| Large-text finger-reading | Removed from UI | Needed its own mode; not on the six-quadrant screen. Source remains unmounted. |
| Camera navigation, journal, daily check-in, marketplace, wake word, 2FA, compose/email, find-my-phone as a separate mode | Removed from UI / stub in repo | Not reachable in the running app. Libraries may still exist under `src/` for reuse. |
| Incoming message read-aloud, photo description, location interval ticker, parent dashboard | Removed from UI | Not mounted. |
| Braille display | Implemented, needs device testing | Each quadrant has a proper accessibility label for VoiceOver/TalkBack; Grade 1 mapping still exists in `src/braille`. |
| Spatial audio | Implemented, needs device testing | Per-quadrant stereo earcons still play on touch. |
| Offline lessons | Implemented, needs device testing | Letters, numbers, and phrases are bundled. STT and location need the device/OS. |
| Store / EAS production builds | Configured, not built or submitted | Placeholders only. Do not treat this pass as a store release. |

## SOS limits (please read)

Not a substitute for emergency services. 911 is used for Canada. The beacon works only while the app is open. iOS cannot silently dial or SMS; the OS may require a confirm tap. Android SMS uses the composer unless a special send permission is later granted (this app uses the composer). If location permission is denied, that is spoken and 911/contact remain available. A phone that is off or force-closed cannot help.
