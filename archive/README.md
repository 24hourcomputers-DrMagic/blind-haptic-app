# Archived multi-screen UI

The shipping app is a single six-quadrant screen (`App.tsx` at the repo root).

This folder keeps the previous eight-quadrant, multi-screen app (`legacy-eight-quadrant/App.tsx`) so that work is not lost. It is not imported by the runtime app. Many supporting modules remain under `/src` (haptics, lessons, compose, photo flow, marketplace schema, wake-word stubs, and so on) for reuse and unit tests, but they have no menus or extra screens in the running UI.

Large-text finger-reading lived on its own screen and was removed from the UI path; see `src/screens/ReadingScreen.tsx` (not mounted).
