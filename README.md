# Blind Haptic App

A voice-first accessibility app for blind and low-vision users (iOS and Android, React Native + Expo).

This repository is under active construction. The current commit is the Expo TypeScript scaffold plus the planned native modules (haptics, speech, audio, speech recognition, local storage).

## Planned features

- Eight-quadrant home keyboard (2×4) for alphabet lessons
- Voice as the primary interface: the app speaks every screen and listens for spoken answers
- Distinct sound cues and haptic patterns for each quadrant, letter, and action
- Question flow with next, skip, and yes/no — by touch or voice
- Large-text finger-reading mode with haptic word feedback

## Run it

```bash
npm install
npx expo start
```

Speech-to-text uses `expo-speech-recognition` and needs a development build (it is not fully available in Expo Go). A typed-command fallback is planned so the app stays usable without a mic.

More architecture notes, the haptic map, and the sound-cue map will land in this README as the first working milestone is pushed.
