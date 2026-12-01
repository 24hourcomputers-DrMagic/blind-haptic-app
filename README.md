# Haptic Letters

A one-screen learning app for blind and low-vision users, and simple enough that a seeing adult can use it with no instructions.

The whole app is **six quadrants** that fill the display, including the bottom edge, the area under a status bar or notch, and the home-indicator strip. There are no menus, modes, bars, or extra screens, and no dead zones. Touch anywhere and you are in one of the six. The first touch speaks the name immediately. A second touch uses it.

The earlier web demo could leave a limited hit area at the bottom: the old multi-screen UI had a command bar and Listen/Stop row, and on the web the page root often did not fill the viewport (`100vh` and an unsized `#root`). This build uses one full-window touch layer (`position: fixed; inset: 0; height: 100dvh`) measured from the actual window size.

**Repository:** https://github.com/24hourcomputers-DrMagic/blind-haptic-app  
**Web demo:** https://24hourcomputers-drmagic.github.io/blind-haptic-app/

## The six quadrants

Two rows of three, edge to edge:

```
┌──────────────────┬──────────────────┬──────────────────┐
│     Letters      │     Numbers      │     Phrases      │
│    (top left)    │   (top center)   │    (top right)   │
├──────────────────┼──────────────────┼──────────────────┤
│      Repeat      │       Yes        │       Help       │
│   (bottom left)  │  (bottom center) │  (bottom right)  │
└──────────────────┴──────────────────┴──────────────────┘
```

- **Letters / Numbers / Phrases** — first touch hears the name; second touch starts or continues that lesson (the next letter, number, or phrase).
- **Repeat** — hear the current letter, number, phrase, or question again.
- **Yes** — if the app asked a yes/no question, this answers yes; otherwise it means “I know this, next.” You can also **say no**.
- **Help** — hears where you are and how the six squares work. **Hold Help for about two seconds** for SOS (rising sound, it will say “keep holding for SOS”).

You can also speak: letters, numbers, phrases, repeat, yes, no, next, help, where am I, set my emergency contact, call 911, SOS.

## How to run

```bash
npm install
npx expo start
npm test
npm run typecheck
```

## SOS

Hold **Help** for two seconds (or say “SOS”). The same six squares temporarily become:

```
┌──────────────────┬──────────────────┬──────────────────┐
│     Call 911     │  Call my contact │ Share my location│
├──────────────────┼──────────────────┼──────────────────┤
│      Repeat      │    Cancel SOS    │       Help       │
└──────────────────┴──────────────────┴──────────────────┘
```

The app says “SOS is active,” plays a loud repeating beacon, and vibrates until you cancel. 911 is the emergency number in Canada. A contact can be set by voice (“set my emergency contact,” or when you first choose Call my contact). Location is spoken and then offered in the phone’s message sheet — you must tap Send yourself. This is **not** a substitute for emergency services. The beacon only runs while the app is open. iOS (and Android without a special SMS permission) cannot dial or text silently; the system may ask you to confirm.

If location permission is denied, the app says so and still offers 911 and your contact.

## What was removed from the UI

The earlier multi-screen app (eight quadrants, menus, settings, tutorial, dashboard, journal, marketplace, camera navigation, compose, and large-text reading mode) is **out of the runtime path**. The old root app is in `archive/legacy-eight-quadrant/`. Large-text finger-reading needed its own mode, so it is not in this screen. Reusable libraries (haptics, lesson content, pack schema, and so on) stay under `src/` for tests and later use. See `archive/README.md` and `docs/FEATURE_STATUS.md`.

## Accessibility

Each quadrant is a button with an `accessibilityLabel` (name and position). With VoiceOver or TalkBack off, a direct touch speaks at once and a second touch activates. With a screen reader on, explore-by-touch uses the system, and a double-tap activates. On Help, a long hold (or saying “SOS”) starts SOS.

## Tests

Hit-mapping is checked on several screen sizes, including corners and edges, so no point falls outside a quadrant. Touch speech/activation, lesson state, and the SOS state machine (hold, activate, cancel, 911, no-contact fallback, location fallback) are unit tested. The web demo also has tests for the locked viewport, `touch-action: none`, direct-touch policy (including the react-native-web screen-reader stub), pointer/touch hit mapping, and Android Chrome speech helpers.

## Honest limits

Speech and haptics feel their best on a real phone. The web demo speaks through the browser: some browsers stay silent until a first tap, and Android Chrome in particular needs that tap to unlock speech. Spoken answers need a development or production build (and a microphone); they may be unavailable in Expo Go or some browsers. Spatial earcons and vibration are supporting cues only. SOS cannot call or text if the phone is off, and it cannot bypass the system confirm sheet. The live web demo has been checked in mobile browser emulation; it has not been verified on a physical Android phone from this workspace.

## License

MIT (see `LICENSE`).
