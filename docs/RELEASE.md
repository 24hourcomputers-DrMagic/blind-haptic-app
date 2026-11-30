# Release guide (iOS App Store and Google Play)

This repository is **configured** for two production builds from one shared TypeScript codebase. Builds have **not** been run in a paid EAS account in this pass, and the app has **not** been submitted to either store. Do not spend money or create paid accounts on behalf of the project until the owner is ready.

Placeholder application IDs (change before submit):

- iOS bundle identifier: `com.drmagic.blindhapticapp`
- Android package name: `com.drmagic.blindhapticapp`

Profiles in `eas.json`:

- `preview` — internal distribution (Android APK, iOS ad hoc / internal)
- `ios-production` — App Store IPA
- `android-production` — Play App Bundle

## What the caller must provide

Checklist — none of this is in the repo, and none of it should be committed if it is a secret.

- [ ] Apple Developer Program membership (**$99 USD per year**)
- [ ] Google Play developer account (**$25 USD one-time**)
- [ ] Identity / D-U-N-S number if the account is an organization
- [ ] Agreement on final bundle IDs (replace the `com.drmagic.*` placeholders)
- [ ] An EAS account, with `eas login` and `eas init` on this project (records a project ID; not a secret, but owner-specific)
- [ ] Signing credentials through EAS (iOS distribution cert + profile, Android keystore). Let EAS generate and store them. **Do not commit keystores, `.p8` keys, or `.jks` files.**
- [ ] App Store Connect app record and the numeric `ascAppId`
- [ ] Google Play app record and a Play Console service account JSON (keep it in `credentials/`, already gitignored)
- [ ] A public **privacy policy URL**
- [ ] A public **support URL** (email or web)
- [ ] Age rating questionnaire answers
- [ ] A legal review of children’s data rules: **COPPA** (US), **PIPEDA** (Canada), Apple Kids Category rules, and Google Play Families policy
- [ ] If online photo description will be enabled: a vision API host and key, stored only on device or in EAS secrets, never in git
- [ ] Final icon and screenshots (see `docs/STORE_LISTING.md`); current icon/splash are placeholders
- [ ] Content rating / Kids category decision (this app is for children and adults who are blind; treating it as a kids app has extra review and data rules)

## One-time setup

1. Install EAS CLI: `npm install -g eas-cli` (or `npx eas-cli`).
2. `eas login` as the owner.
3. `eas init` in this repo, then put the project ID in `app.config.ts` / EAS, not a secret file if it is public.
4. `eas credentials` for iOS and Android, or let the first production build create them.
5. Replace placeholder bundle IDs in `app.config.ts`.
6. Confirm `app.config.ts` usage descriptions and Android permissions still match the shipped features.

## Build (do this only when logged in and willing to use EAS build minutes)

```bash
npx eas-cli build --platform ios --profile ios-production --non-interactive
npx eas-cli build --platform android --profile android-production --non-interactive
```

Preview / testers:

```bash
npx eas-cli build --platform ios --profile preview
npx eas-cli build --platform android --profile preview
```

If `eas-cli` is not logged in, skip the build and validate locally instead:

```bash
npm run typecheck
npm test
npx expo-doctor
npx expo prebuild --no-install
```

`prebuild` generates native projects for inspection. Those `/ios` and `/android` folders are gitignored. They are not a substitute for an EAS production build.

## Submit (owner only, after a successful store build)

```bash
npx eas-cli submit --platform ios --profile ios-production
npx eas-cli submit --platform android --profile android-production
```

Fill in `YOUR_APP_STORE_CONNECT_APP_ID` and place the Play service account JSON where `eas.json` points (`credentials/google-play-service-account.json`, gitignored).

## Platform differences baked into the builds

Handled in `src/platform/PlatformFeatures.ts` and the notification-reader module:

- **Android production:** incoming SMS-package message read-aloud can be enabled after Notification Listener access and parent consent. The config plugin registers the service.
- **iOS production:** that path is unsupported. The app instead gives voice-guided steps for Apple’s Announce Notifications and Siri. Do not claim in the App Store listing that this app reads iMessage or SMS.

## Secrets policy

Never commit:

- API keys (vision, EAS, or otherwise)
- iOS distribution certificates or `AuthKey_*.p8`
- Android keystores
- Google Play service account JSON
- `.env` files with real values

`.gitignore` already excludes the usual credential patterns. Use EAS Secrets or on-device parent settings for the optional vision endpoint.
