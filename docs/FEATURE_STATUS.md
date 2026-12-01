# Feature status

The shipping UI is the **side-panel app** (Home, Back, Help, Menu, and seven panel buttons). Details and honesty notes are in the root `README.md` and in `docs/BUTTON_DESIGN.md`. Status below is a compact copy.

| Feature | Status | Notes |
| --- | --- | --- |
| Side panel, Home, Back, Help | Implemented and tested | Help bypasses the screen machine and works from every state, including a corrupted screen. |
| Immediate speech and vibration on tap | Implemented and tested | First press announces; second press activates. Web speech starts in the same gesture. |
| Letters / Numbers / Phrases | Implemented and tested | Live inside the panel. |
| Camera + outside tap closes | Implemented and tested in unit tests; Playwright uses a fake stream when run | Says “Camera closed,” stops tracks, returns home. Opening tap does not close it. Object modes have no reliable detector in the web demo. |
| Help me get somewhere | Implemented and tested with mocks | Live: Nominatim + OSRM, no keys. |
| Read this for me | Implemented; accuracy measured on generated images only | See the OCR test log. Real camera photos were not measured. |
| SOS (hold SOS) | Implemented and tested (logic) | Separate from Help. 911 is the emergency number in Canada. |
| Store / EAS production builds | Configured, not built or submitted | Placeholders only. |

## SOS limits

Not a substitute for emergency services. The beacon works only while the app is open. iOS cannot silently dial or SMS. If location permission is denied, that is spoken and 911/contact remain available. A phone that is off cannot help.

## What this environment did not verify

A physical Android or iPhone, TalkBack/VoiceOver, real-world OCR photos, or live turn-by-turn walking in the street.
