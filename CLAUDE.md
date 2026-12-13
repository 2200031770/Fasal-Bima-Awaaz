# Fasal Bima Awaaz: project brief (current architecture)

A voice-first web app (PWA) that helps a small Indian farmer PREPARE a crop-loss report. It does not file anything.

## Facts and honesty
- Official ways to report: the Crop Insurance app, toll-free 14447, the bank branch, the agriculture office. Rules live in `src/config/rules.js`, each marked "verify on the official PMFBY website".
- The 72-hour window applies to certain localised calamities and post-harvest loss. It is NOT a universal rule; the UI must not present it as one. (Known gap: `CountdownCard` still shows it for every report. Make it conditional on verified rules before real use.)
- Be honest. Never claim a report was filed, accepted or paid. Never invent a name, survey number, policy number, crop or date. Never state a recognition accuracy that was not measured with `npm run benchmark:stt`.
- Report status words: prepared, saved on this phone, shared by the farmer, submission pending, submission acknowledged. Only a verified official channel may produce "acknowledged".

## Architecture (this REPLACES the old "no backend, no network, browser voice only" rules)
- Frontend: React 18 + Vite + Tailwind, plain JavaScript. Hash routing for `#/check` and `#/reports`.
- Backend (`server/`): small Node server that holds the API keys and calls Sarvam (speech to text `saaras:v4`, text to speech `bulbul`) with Groq Whisper as a backup. It stores NOTHING about farmers. Keys never reach the browser.
- Dev: `npm run dev` starts backend (port 3001) and Vite together. Vite proxies `/api` to 3001. `PORT` is honoured for hosting.
- Voice chain for listening: Sarvam, then Groq, then the browser's Web Speech API, then (no internet) record and queue in IndexedDB (`src/lib/outbox.js`). Each transcript carries the engine that produced it; a fallback is never silent.
- Speaking chain: recorded clip (`public/audio`), then Sarvam voice, then the browser voice. Generate the clips with `npm run audio:sarvam`.
- Farmer's consent: cloud voice is used only after the farmer says OK on the mode screen (`fba.consent.cloudvoice`).

## Journey
language (suggest + confirm) -> mode ("Tell your story" | "Step by step") -> story -> understood (confirm each heard value) -> questions (only what is missing) -> field (location + rear camera, only if at the field) -> summary (spoken read-back, explicit "everything correct?").
Both modes write the same report shape (`schemaVersion: 2`). Fields to collect are configured in `RULES.reportFields`.

## Rules for changes
1. Extracted values start as "heard" and need the farmer's confirmation. Rules extraction in `src/lib/extract.js` only takes a value when words in the transcript support it, and keeps that evidence.
2. Speech recognition accuracy and field parsing are separate problems. Fix the right one (see `benchmark/README.md`).
3. Do not collect bank details. Do not store audio in a saved report. Ask for microphone, camera and GPS only at the moment they are needed.
4. Text at least 20px, tap targets at least 56px, aria-live for status, `html lang` set to the chosen language.
5. New spoken strings go in `src/config/flowStrings.js` for ALL 10 languages (a test enforces it). All translations still need a native-speaker review.
6. Tests: `npm run test:pure` (plain Node, no install needed beyond Node 20+) and `npm test` (Vitest, needs `npm install`). Report what was run and what was not.
