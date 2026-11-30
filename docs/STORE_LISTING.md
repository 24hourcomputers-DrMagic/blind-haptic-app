# Draft store listing

These are drafts for the caller to edit before submission. They are not live on the App Store or Google Play.

## Shared title and subtitle

- **Title:** Haptic Letters
- **Subtitle / short description (80 characters or fewer):** Voice-first letters, numbers, and phrases for blind children and adults.

## Full description (draft)

Haptic Letters is a voice-first learning app for people who are blind or have low vision. A simple eight-quadrant keyboard fills the screen. Each quadrant has its own position, texture name, sound, and vibration pattern so you can find it without looking.

Learn the alphabet, numbers, and short everyday phrases through spoken lessons. Questions are yes or no. You can answer by talking, by touch, or by typing. Large-text reading mode lets you move a finger over oversized words and feel a distinct vibration for each word.

The app speaks every screen and confirms every action. You can always say help, repeat, back, or home.

Parents can open a local dashboard, protected by a short math question, to hear progress, streaks, time spent, and accuracy. Progress stays on the device. There is no cloud account.

Optional tools include composing a message by voice, attaching a photo after you hear and confirm a description, and (on Android, with explicit permission) hearing incoming text messages read aloud. On iPhone, use Apple’s built-in Announce Notifications instead — this app cannot read iMessage or SMS on iOS.

Lessons, sounds, and haptics work offline. Speech recognition works offline when the device has a language pack and you are using a full install of the app.

## Keywords (draft)

blind, low vision, VoiceOver, TalkBack, braille, haptic, accessibility, alphabet, learn letters, visually impaired, screen reader, children, education

## Category

- App Store: Education (primary). Accessibility is not a top-level category; mention it in the description and in the accessibility Nutrition Label.
- Google Play: Education.

## Content rating notes

The app is a learning tool with no user-generated social feed, no third-party ads in the shipped client, and no in-app purchases in this version. A parent gate sits in front of the dashboard and sensitive settings. Message compose and photo description can involve personal data (contacts, photos, message text) and must be rated and disclosed honestly. If you submit in a children’s category, reviews are stricter.

## Kids / Families policy notes (important)

- **Apple Kids Category:** Only submit here after a legal and policy review. Kids Category apps have tight rules on data collection, links out of the app, advertising, and purchases. This app includes optional contacts, microphone, camera, photos, and (Android) notification access. Those features may be a poor fit for Kids Category unless they are removed or heavily restricted for child accounts.
- **Google Play Families / Designed for Families:** Similar scrutiny of data, ads, and APIs. Notification listener access, contacts, and off-device photo description are sensitive and must be disclosed, limited, and justified. Default is that online vision and cloud speech are off.
- Recommended default for a first listing: Education for a mixed audience of children **and** adults, with a parent gate, not a claim that the app is a “kids-only” playground until counsel reviews COPPA, PIPEDA, and store rules.

## Privacy policy (draft — must be hosted at a real URL before submit)

Haptic Letters stores lesson progress, speech settings, and optional consents on the device. We do not create a cloud account for this app.

The microphone is used when you choose to speak commands or answers. Speech is processed on the device when possible. Cloud speech recognition is off unless a parent turns it on.

Contacts, camera, and photos are used only when you compose a message or attach a photo. If you use an optional online description service, the photo is sent to that service only after a spoken warning and your yes. Photos of people are sensitive. We do not bundle a third-party vision key.

On Android, incoming message read-aloud works only if you grant Notification access and a parent enables it. The app does not read notifications for that purpose until both are true. On iOS, this app cannot read your text messages.

This draft is not legal advice. The owner must publish a final policy and review children’s privacy law (COPPA in the United States, PIPEDA in Canada, and any other region of distribution).

## Data safety / App Store privacy nutrition label (draft answers)

Collect only what the feature needs, on device, unless the user opts into an online describer or cloud STT.

| Data | Collected? | Linked to identity? | Used for tracking? | Notes |
| --- | --- | --- | --- | --- |
| Lesson progress, streaks, accuracy | Yes, on device | No | No | AsyncStorage |
| Speech settings (rate, voice) | Yes, on device | No | No | |
| Microphone audio | Transient, when listening | No | No | Not stored by the app |
| Contacts | Accessed on demand for compose | No | No | Not uploaded by the app |
| Photos | On demand for compose | No | No | Leave the device only after warning + yes, if online description is enabled |
| Messages you compose | Handed to the system mail/SMS sheet | No | No | Not stored on a server of ours |
| Incoming notifications (Android) | Read aloud only with consent | No | No | SMS packages only by default |

Do not check “tracking” or “third-party advertising” for the shipped client. If a later vision vendor’s terms involve their own collection, disclose that vendor explicitly.

## Screenshot plan

Current icon and splash are placeholders (`assets/icon.png`, `assets/splash-icon.png`, dark `#0a0a0b` background). Capture these on real devices before submit (include VoiceOver/TalkBack running if possible):

1. Home eight-quadrant keyboard, high contrast.
2. A letter group open (large letters).
3. A quiz screen showing Yes / No / Next / Skip.
4. Large-text reading mode with oversized words.
5. Compose confirmation (“Ready to send… say yes”).
6. Parent dashboard summary (no personal child name required).

Sizes: follow current App Store iPhone 6.7" and 6.5" requirements, iPad if you keep `supportsTablet`, and Google Play phone screenshots at the Play Console’s listed dimensions. Add a short caption that the app is designed to be used without looking.

## Support contact

Placeholder: use the owner’s public support URL and email once chosen. App Store and Play both require a way to reach the developer.
