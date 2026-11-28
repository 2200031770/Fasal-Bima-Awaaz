# Fasal Bima Awaaz

A voice-first helper that gets a small farmer ready to report crop damage inside the 72-hour window of the PMFBY crop insurance scheme.

Built for **India Runs on Voice** (Scaler x Wispr Flow), Round 2. Theme: **Livelihoods and small business**. Team: [TEAM NAME].

> This is a guide. It does not file your claim and is not an official insurance app.

---

## The problem

When hail, flooding or a landslide damages an insured crop, the farmer has to report it within 72 hours, or the claim can be rejected. The report needs details such as the farmer's name, the survey number of the insured plot, the crop, the policy or application number, a mobile number and bank details. Many farmers read little, are stressed, and are standing in a damaged field with a basic phone.

Evidence (see Sources at the end):
- Farmers in Osmanabad believe claims were denied on the technicality of late notice.
- About 2.4 crore farmers were insured for Kharif 2026. Only those hit by local damage need the 72-hour report in a given season, and we do not have a reliable figure for that.
- Parliament data shows individual farm-level claims rejected or denied rising from about 93,000 (2017-18) to over 9 lakh (2019-20). The data does not say why each was rejected, so late reporting is only one possible cause. These figures are old.

## What it does

1. The farmer picks any of the 10 supported Indian languages (Telugu, Hindi, English, Marathi, Tamil, Kannada, Bengali, Gujarati, Malayalam, Punjabi — all enabled with full UI and parser word lists).
2. The app asks eight questions, one at a time, out loud: what happened, when, crop, plot or survey number, policy or application number, mobile number, bank name, last four digits of the account.
3. The farmer taps the microphone and speaks. The app removes filler sounds (um, uh, matlab, ante), handles self-corrections, shows what it understood in large text, reads it back, and asks them to confirm.
4. A 72-hour countdown stays on screen.
5. A summary screen puts the toll-free 14447 call button and spoken call script first, alongside official ways to report (Crop Insurance app, toll-free 14447, bank branch, agriculture office).
6. Tap-friendly quick choices and typing are always available as a fallback if speech fails.

## What it does NOT do

- It does not file, send or track any claim.
- It does not promise acceptance or payout, and never says a claim is rejected.
- It does not show weather, prices or claim status.
- It does not record or store audio.

## Quick start (Docker, one command)

Requirements: Docker with Compose.

```bash
docker compose up --build
```

Then open http://localhost:3000. No keys and no `.env` file are needed.

## Run locally without Docker

```bash
npm install
npm run dev      # development server
npm test         # unit tests
npm run build    # production build into dist/
```

## Using the microphone

Browsers only allow the microphone on `https` pages or on `localhost`. Opening the app by an IP address over plain `http` blocks the microphone; the app then shows a message and continues in typed mode.

Use Chrome (Android or desktop). Chrome's speech recognition needs an internet connection, and Chrome's speech service may process audio on remote servers. The app does not record or store audio, but the browser's speech service may process it.

Open `/#/check` (Voice check) to see what your device supports before using the app.

## Language support

All 10 languages below have full native UI strings, questions, digit words, crops, and damage/time parsers enabled:

| Language | Recognition code | Notes |
|---|---|---|
| Telugu (`te-IN`) | `te-IN` | Draft native strings; pending field test with farmers |
| Hindi (`hi-IN`) | `hi-IN` | Draft native strings; pending field test with farmers |
| English (`en-IN`) | `en-IN` | Full UI and parser |
| Marathi (`mr-IN`) | `mr-IN` | Full UI + English parser fallbacks |
| Tamil (`ta-IN`) | `ta-IN` | Full UI + colloquial spoken digit words + English fallbacks |
| Kannada (`kn-IN`) | `kn-IN` | Full UI + English parser fallbacks |
| Bengali (`bn-IN`) | `bn-IN` | Full UI + English parser fallbacks |
| Gujarati (`gu-IN`) | `gu-IN` | Full UI + English parser fallbacks |
| Malayalam (`ml-IN`) | `ml-IN` | Full UI + English parser fallbacks |
| Punjabi (`pa-IN`) | `pa-IN` | Full UI + English parser fallbacks |

Speech recognition accuracy in the browser depends on the user's device, Chrome speech service, and background noise; quick-pick cards and typing fallback are built in.

## Privacy

Reports are saved only on the device (browser localStorage). There is no backend, no account and no analytics.

## Tech stack

React 18, Vite, Tailwind CSS, Vitest. Browser Web Speech API for listening and speaking. Docker (nginx) for one-command start. No database and no external services.

## Project structure

```
src/config/languages.js   one entry per language
src/config/rules.js       the PMFBY facts, each marked "verify on the official website"
src/lib/                  speech, parse, countdown, validate, storage
src/flow/                 question flow state machine
src/components/           screens and widgets
tests/                    unit tests
Dockerfile, docker-compose.yml, nginx.conf
```

## Known limitations

- Native wording across languages is a draft and needs native-speaker review and real-field voice testing on basic Android phones.
- Browser speech recognition may end a session early on a long pause; the app restarts it up to three times within the silence window.
- Rules differ by state and change over time. Verify on the official PMFBY website before relying on any number or rule.
- Prototype only: the full version is planned for the finale.

## Sources

- PMFBY 72-hour reporting rule: https://www.goodreturns.in/news/pmfby-crop-loss-reporting-rules-hailstorm-alert-india-011-1497555.html
- Osmanabad farmers and late-notice denials: https://ruralindiaonline.org/bn/articles/in-osmanabad-crop-insurance-no-assurance
- Farmers insured, Kharif 2026: https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc_9735_20260829_18493301.pdf
- Rejected individual claims (Rajya Sabha answer): https://rsdebate.nic.in/bitstream/123456789/714185/1/PQ_253_05022021_U483_p50_p50.pdf
- Whisper and Indian languages: https://arxiv.org/html/2412.19785v1

## Team

[TEAM NAME]: [NAME 1], [NAME 2].
