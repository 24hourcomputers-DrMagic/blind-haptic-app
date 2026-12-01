# Button design

The shipping UI is a **side panel of large, predictable buttons**, plus a full-window stage. There are no tiny hit areas and no dead zones: every point on the display belongs to Home, Back, Help, the Menu tab, a panel button, or the stage.

Brought to you by The Very Best Company, [theverybestcompany.com](https://theverybestcompany.com).

## Persistent buttons (top bar)

These three stay at the top in a fixed order, with the panel open or closed, in every screen, including SOS, camera modes, open lists, and a recovered/corrupted state. They bypass the menu state machine. Home and Help always work.

| Button | First press | Second press | Hold |
| --- | --- | --- | --- |
| **Home** | Speaks “Home,” stops the camera and navigation, and returns to the start screen. Always works. | Same as first press. | — |
| **Back** | Returns to the previous screen, or says you are already on the start screen. Closes the camera if it is on. | Same as first press. | — |
| **Help** | Speaks the short orientation guide (panel, every top-level button, second-press lists, Home reset, camera-close gesture). Cancels in-flight speech first. This is **not** SOS. | Stops the guide, or plays it again if it has finished. | — |

Guide line for Help: *Press Help from any screen to hear this guide. Press Help again to stop it or to hear it again. Help is not SOS.*

## Menu tab

A tall tab on the left edge opens or closes the side panel. It stays in the same place. Press it to hear “Menu open” or “Menu closed.” Home, Back, and Help remain visible when the list is closed.

## Panel buttons (left column, when open)

Press any button once to hear its name (and a short hint) and feel a vibration. Press the same button again within about a second to use it.

| Button | First press | Second press | Hold |
| --- | --- | --- | --- |
| **Letters** | “Letters.” | Start or continue a letter lesson. Further presses offer Repeat, Yes (next), or the next letter. | — |
| **Numbers** | “Numbers.” | Start or continue a number lesson. | — |
| **Phrases** | “Phrases.” | Start or continue a phrase lesson. | — |
| **Camera** | “Camera.” | Hear the camera modes, then press again to start **Descriptive view**. Modes: Descriptive view, Find a person, Obstacles, Lights, Find keys, Currency. | — |
| **Help me get somewhere** | “Help me get somewhere.” | Set a destination by voice or with the large text box. The app repeats it back for confirmation, then offers walking directions. | — |
| **Read this for me** | “Read this for me.” | Says “Reading,” then reads text in front of the camera. If none: “No text found.” A further second press opens: Read again, Slower, Spell it out, Stop. | — |
| **SOS** | Announces SOS and that it is not the Help guide. | — | Hold about two seconds to start SOS. The six SOS actions are Call 911, Call my contact, Share my location, Repeat, Cancel SOS, Help. |

## Gestures on the stage (outside the buttons)

- **Camera on:** one tap outside the buttons closes the camera, stops the stream and detection, returns to the home panel, vibrates, and says **“Camera closed.”** The tap that opened the camera cannot immediately close it.
- Panel, Home, Back, Help, and SOS still work while the camera is on and do **not** count as outside taps.
- **Camera off:** a tap on the stage is not a dead zone. The app tells you where you are and how to get home.
- **Three quick taps:** take a picture.
- **Four quick taps:** start or stop a recording.
- Single-tap close waits a short moment so three- and four-tap gestures can be recognized.

## Camera modes

Descriptive view uses on-device light, motion, and color hints only. Find a person, keys, and currency do **not** have a reliable object detector in the web demo; the app says so and falls back to the simpler view. This is not a substitute for a cane or a guide dog.

## Voice and vibration

Every top-level button speaks and vibrates on tap. Captions on screen mirror the speech. Speech rate is moderate by default; “Slower” is offered after reading text.
