# Fasal Bima Awaaz: project brief
A voice-first web app that helps a small Indian farmer prepare the report of crop damage that must be made within 72 hours under the PMFBY crop insurance scheme. Hackathon prototype: ONE core flow that works end to end, not a full product.

## Facts (keep in src/config/rules.js, each marked "verify on the official PMFBY website")
- When hail, flooding or a landslide damages an insured crop, the farmer must report it within 72 hours or the claim can be rejected.
- The report needs: farmer name, survey number of the insured plot, crop, policy or application number, mobile number, bank details.
- Official ways to report: the Crop Insurance app, toll-free number 14447, the bank branch, the agriculture office.
- Users read little, are stressed, outdoors, on a basic Android phone in Chrome.
- The app does NOT file claims and always says so.

## Hard rules
1. Plain JavaScript (ES2022), React 18, Vite, Tailwind CSS, Vitest. No TypeScript, no backend, no database, no login, no analytics, no network calls.
2. No secrets or env vars. .gitignore has node_modules, dist, .env.
3. Be honest. Never claim a claim was filed, accepted or paid. Never invent weather, prices or claim status. Never say a claim is rejected. Never say a feature works unless you ran it.
4. Voice is the main way to use the app. Typing is only a fallback.
5. Mobile first, 360px wide. Text at least 20px, tap targets at least 56px, high contrast, one main action per screen, aria-live for status messages, html lang set to the chosen language.
6. Speech uses only the browser Web Speech API. The microphone only works on https or localhost.
7. Tap-to-talk. Never auto-start the microphone.
8. Write all code yourself. Remove every Vite template sample file. The project must contain our own code of at least 300 lines.
9. The app must start and show its main screen with no keys. Docker: docker compose up --build serves the app on host port 3000 (not a default nginx page).
10. Work in stages. After each stage: run build and tests, fix problems, commit. Then report DONE, VERIFIED (commands run and results), NOT VERIFIED, NEXT.

## Structure
src/main.jsx, src/App.jsx (useState plus window.location.hash for #/check and #/reports; no router library)
src/config/languages.js, src/config/rules.js
src/lib/speech.js, parse.js, countdown.js, validate.js, storage.js
src/flow/flowReducer.js
src/components/ LanguageScreen, QuestionScreen, MicButton, TypedInput, CountdownCard, SummaryScreen, ReportsScreen, VoiceCheckScreen, Banner
tests/ parse.test.js, countdown.test.js, validate.test.js, storage.test.js
Dockerfile, docker-compose.yml, nginx.conf, README.md
