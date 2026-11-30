# Find my phone

Added in the 30 November 2026 pass.

## What works in the app

Say **find my phone** or **help me find my phone**. The app plays a loud patterned beacon and explains itself. Say **stop find my phone** when you have it.

This only runs **while Haptic Letters is open**.

## What this app cannot do

It cannot ring a phone that is turned off, in airplane mode without a path to the network, or force-closed. An in-app sound cannot start if the operating system has killed the app.

## Better routes when the app is closed

- **iPhone:** Apple Find My, or “Hey Siri, find my iPhone,” on another Apple device or a trusted person’s device.
- **Android:** Google Find Hub (Find My Device) at android.com/find. The phone must be on and have a network connection.

A parent-triggered “ring my phone” interface is sketched as a mock service (`src/findphone/ringService.ts`). There is **no live push server** in this repository. A real companion web page would need a push provider, a development build, and explicit consent.

## Privacy

The in-app beacon does not send your location or audio anywhere. OS Find My / Find Hub are Apple or Google services with their own policies.
