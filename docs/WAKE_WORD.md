# Wake word

Hands-free “say a chosen word to summon the app” is designed as an opt-in service. **No keyword-spotting engine is bundled in this build.**

## Intended design

- Off by default. Requires microphone permission and a spoken confirmation.
- User-chosen phrase and a sensitivity control.
- Audio processed **on-device only**, not recorded, not uploaded.
- When it fires, the app should say “I’m listening.”

To hook up a real engine you would add, in a development build, something like:

- Picovoice Porcupine (commercial license / access key — never commit the key)
- openWakeWord or Vosk keyword mode (check each project’s license)

## Platform limits

- **iOS:** background microphone is restricted. A wake word can run only while this app is in the foreground. To open the app when it is closed, use Siri Shortcuts or “Hey Siri, open Haptic Letters.”
- **Android:** always-on listening needs a foreground service and a persistent notification. This version does not ship that service.

Always-on listening uses extra battery. Leave it off unless you need it.
