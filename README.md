# Haptic Letters

A voice-first learning and everyday-assistance app for blind and low-vision people. Large, predictable buttons. Every tap speaks and vibrates. A seeing adult can use it with no instructions.

**Brought to you by The Very Best Company, [theverybestcompany.com](https://theverybestcompany.com).**

**Repository:** https://github.com/24hourcomputers-DrMagic/blind-haptic-app  
**Web demo:** https://24hourcomputers-drmagic.github.io/blind-haptic-app/

## What it is

The display has a **fixed top bar** (Home, Back, Help), a **Menu tab** that opens or closes a left-hand column of large buttons, and a **stage** that fills the rest of the window. There are no dead zones. Help speaks a short guide from any screen. Home always resets to the start screen, even if other state is confused.

## Honest feature status

| Feature | Status | Notes |
| --- | --- | --- |
| Side panel, Home, Back, Help | Implemented and tested | Help bypasses the screen machine. Guide text is generated from the button catalog. |
| Letters / Numbers / Phrases lessons | Implemented and tested | Second press starts the lesson. |
| Camera, descriptive view | Implemented with simple on-device hints | Light, motion, and color only. No cloud vision. Object modes speak an honest fallback. |
| Tap outside to close camera | Implemented and tested (unit + Playwright when a fake stream is available) | Says “Camera closed,” vibrates, stops tracks, returns home. Opening tap does not close it. |
| Help me get somewhere | Implemented with injectable geocoder/router | Live demo uses OSM Nominatim + public OSRM walking routes, no API keys. Public servers have rate limits. |
| Read this for me | Implemented; OCR accuracy measured on generated images | Browser `TextDetector` when present; otherwise a spoken fallback. CLI Tesseract accuracy on clean generated signs is reported in tests. Real camera photos were not measured. |
| SOS | Implemented and tested (logic) | Hold SOS for two seconds. Not a substitute for emergency services. |
| Speech and haptics | Implemented; need a real device to judge feel | Web speech is started in the same tap (Android Chrome). |
| Store / EAS production builds | Configured, not built or submitted | Do not treat this as a store release. |

## Setup

```bash
npm install
npx expo start
npx expo start --web
npm test
npm run typecheck
npx expo export --platform web --output-dir dist-web
```

EAS profiles live in `eas.json`. Production builds need your Apple and Google developer accounts, signing, and a privacy policy. See `docs/RELEASE.md`.

The web demo is published to GitHub Pages from the `gh-pages` branch, keeping the `/proposal/` folder.

## Architecture

The UI (`src/runtime/Shell.tsx`) is a thin shell over a pure state machine (`src/runtime/machine.ts`). Feature code is split so it can be tested without a device:

- `src/panel` — button catalog and layout
- `src/guide` — Help script, generated from the catalog
- `src/gesture` — first/second press, multi-tap, camera-close grace
- `src/camera` — session start/stop, frame hints
- `src/navassist` — geocoding, walking routes, bearings
- `src/ocr` — text-reading helpers and accuracy
- `src/platform` — spoken error catalog and permission helpers
- `src/speech`, `src/haptics` — speech and vibration
- `src/six`, `src/sos` — lessons and SOS logic

Platform adapters (camera, geocoder, router, locator, speech) are functions you can replace in tests.

## Button layout

See [docs/BUTTON_DESIGN.md](docs/BUTTON_DESIGN.md) for the full table. In short:

**Always on top:** Home, Back, Help.

**Menu tab:** open or close the list.

**Panel:** Letters, Numbers, Phrases, Camera, Help me get somewhere, Read this for me, SOS.

**First press** speaks the name and vibrates. **Second press** uses the button (or opens its list). **Home** and **Back** act on the first press. **SOS** starts after a two-second hold. **Help** speaks the guide; a second press stops it or repeats it.

**Gestures:** with the camera on, tap anywhere outside the buttons to close it and hear “Camera closed.” Three quick taps take a picture. Four quick taps start or stop a recording. The tap that opened the camera will not immediately close it.

## Privacy

Camera frames, speech, and location stay on the device or in your browser. The app does not upload images or audio to us. Walking directions and place search, when you ask for them, call the public OpenStreetMap Nominatim and OSRM demo servers — no secret keys are shipped in this app. You can refuse camera, microphone, or location permission; the app will say so and keep Home and Help available.

## Honest limits

- This is **not** a replacement for a cane, a guide dog, or official emergency services.
- Light and motion hints are not reliable distances or object identification.
- Public geocoding and routing servers can be slow, rate-limited, or down. Indoor GPS is poor.
- iOS (and many browsers) will not silently place a call or send a text; the system may ask you to confirm.
- Speech, haptics, camera, and location feel different on a real phone. They have been checked in mobile browser emulation, **not** on a physical Android or iPhone in this pass.
- Store submission is not done.

## License

MIT (see `LICENSE`).
