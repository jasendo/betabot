# BetaBot

Mobile app that turns a photo of an indoor climbing wall into an annotated beta — numbered circles on each hold, colored by body part, with a sequence of moves and short technique cues.

Built with **Expo + React Native + TypeScript** and **Claude vision** (claude-opus-4-7) for hold detection and beta generation.

## Setup

```bash
npm install
cp .env.example .env
# put your Anthropic key in .env (or set it in your shell)
```

You need an Anthropic API key. Get one at https://console.anthropic.com.

The app reads the key from `EXPO_PUBLIC_ANTHROPIC_API_KEY` (Expo inlines `EXPO_PUBLIC_*` env vars at bundle time) or, as a fallback, from `expo.extra.anthropicApiKey` in `app.json`.

> ⚠️ `EXPO_PUBLIC_*` keys are bundled into the client. Fine for personal/dev use; for production, route Claude calls through a backend you control.

## Run

```bash
npm start         # Expo dev server, scan QR with Expo Go on your phone
npm run ios       # iOS simulator (macOS only)
npm run android   # Android emulator
```

Camera and photo library don't work in the web target — use a phone or simulator.

## How it works

1. **Capture** — `components/CaptureScreen.tsx` lets you take a photo (`expo-camera`) or pick from gallery (`expo-image-picker`), then choose the hold color and an optional grade.
2. **Analyze** — `lib/analyzeWall.ts` resizes the image to 1568px max, base64-encodes it, and POSTs to the Anthropic Messages API with a structured-JSON prompt. Returns `holds[]` (id, x, y as fractions of image dimensions) and `moves[]` (number, holdId, body part, technique cue).
3. **Overlay** — `components/BetaOverlay.tsx` draws the photo with a `react-native-svg` overlay: numbered circles colored by body part, dashed lines connecting the sequence. Tap a move in the list to scrub the sequence up to that point.

## Tuning the vision prompt

Hold-detection accuracy lives in `buildPrompt()` inside `lib/analyzeWall.ts`. Iterate there:

- Add few-shot examples for tricky walls (e.g. dense gyms with overlapping problems).
- Tighten the JSON schema instructions if the model adds extra prose.
- For finer x/y precision, send the image at a higher resolution (raise `MAX_DIM`).

## Project layout

```
App.tsx                       # state machine: capture ↔ result
components/CaptureScreen.tsx  # camera + gallery + color/grade picker
components/BetaOverlay.tsx    # photo + SVG overlay + scrollable move list
lib/analyzeWall.ts            # Claude vision client (fetch, no SDK)
app.json                      # Expo config + camera/photo permissions
```
