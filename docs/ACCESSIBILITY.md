# Accessibility audit

Audit of the side-panel web build, run in this environment on 1 December 2026 (America/Vancouver). This is a WCAG-style review of the code, unit tests, and Playwright mobile emulation. **TalkBack and VoiceOver were not run on a real device.**

Brought to you by The Very Best Company, [theverybestcompany.com](https://theverybestcompany.com).

## What was tested

| Topic | Result | How |
| --- | --- | --- |
| Touch targets | Pass on 320×568, 390×844, 412×839, and 768×1024, panel open and closed | `layoutFor` / `minTargetSize` — every control is at least 56 dp, larger than the 48 dp minimum |
| Contrast | Pass | Programmatic WCAG contrast: body and muted text on `#0a0a0b` / `#16161a` meet **7:1 (AAA)**; caption text `#032422` on accent `#2ec4b6`, danger, and focus yellow meet **4.5:1**; teal accent as large text meets **3:1** |
| Roles and names | Pass in code | Home, Back, Help, Menu, and each panel button use `accessibilityRole="button"` and an `accessibilityLabel` taken from the button catalog. Destination field is labelled. Captions use `accessibilityLiveRegion="assertive"` |
| Focus order | Pass in structure | Visual and accessibility order is Home, Back, Help, Menu, then Letters → … → SOS, then the stage / destination field |
| Visible focus | Partial / designed | Focus color is `#ffe066` on `#0a0a0b` (contrast tested). A real keyboard focus ring was not screen-shot in this environment |
| Reduced motion | Pass in unit tests | `motionDuration(true, 240)` is `0`, so the sliding panel does not animate when reduce-motion is on |
| No keyboard trap | Designed | The destination field can confirm or cancel; Home and Help remain in the tab order. Not exercised with a hardware keyboard here |
| Direct touch + screen reader independence | Designed and unit tested | Direct touch does **not** use react-native-web’s `AccessibilityInfo.isScreenReaderEnabled()` (that API always returns true and used to disable taps). Buttons stay labeled for assistive tech |
| Captions mirror speech | Pass in the state machine | Every `speak` effect also sets `caption` |
| Help reachable everywhere | Pass in unit tests | Help and Home work from every screen, including SOS, every camera mode, open lists, panel closed, and a corrupted state |

## What was not tested

- TalkBack on Android or VoiceOver on iOS
- A hardware keyboard on the live site
- A switch-control user
- Real-device haptic quality or TTS latency
- Braille display output
- Zoom (the web demo locks scale so a pinch cannot steal taps; this is an intentional exception, documented in the README)

## Known limits

The web demo is voice-first. If speech synthesis is missing, captions still appear and the app says so. Camera, location, and microphone permission denials have spoken fallbacks and never crash the session. Home and Help remain available after every error.
