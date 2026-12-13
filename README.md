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
7. **Proof pack** on the summary screen: add up to 4 photos of the damage, add the phone's location, and share a
   time-stamped message (details, map link, photo count, hours left of the 72) through the phone's share sheet or
   WhatsApp. This is what a phone call alone cannot give the farmer: evidence made at the moment of reporting.
   Photos and location stay on the phone; the app uploads nothing.

## What it does NOT do

- It does not file, send or track any claim.
- It does not promise acceptance or payout, and never says a claim is rejected.
- It does not show weather, prices or claim status.
- It does not keep audio inside a saved report. While you are offline, a voice recording is held on the phone (IndexedDB) until it can be turned into text, then it is no longer needed.

## Run it on your computer (Windows, macOS, Linux)

```bash
npm install
copy .env.example .env      # Windows.  On macOS/Linux: cp .env.example .env
# put your key in .env:  SARVAM_API_KEY=sk_...
npm run dev
```

`npm run dev` starts the voice backend (port 3001) and the web app (http://localhost:5173) together. Open **Voice check**
in the app: it shows which engine heard you last (Sarvam, Groq or the browser) and why a fallback happened.
If you see "Browser voice" for Tamil, Kannada, Malayalam and the like, the backend is not being reached or has no key:
that is the usual reason regional languages sound or listen poorly.

Tests: `npm run test:pure` (needs nothing installed) and `npm test`. Measure speech accuracy with your own recordings: `npm run benchmark:stt` (see `benchmark/README.md`).

## Quick start (Docker, one command)

Requirements: Docker with Compose.

```bash
docker compose up --build
```

Then open http://localhost:3000. No keys and no `.env` file are needed: without a key the app uses the browser's own voice (which is much weaker for regional languages; see below).

### Recorded voice pack (makes speaking work on every phone)

Phones often have no Telugu or Hindi voice installed, and then the app would be silent. So the fixed sentences
(greeting, 8 questions, "Is this correct?", retry hints, crop and damage names, digits 0-9) are shipped as
audio files in `public/audio/` and played directly. This needs no phone voice, no internet and no key at runtime.
Make the files once and commit them:

```bash
npm run phrases                              # lists every sentence (scripts/phrases.json)
SARVAM_API_KEY=xxxx npm run audio:sarvam     # with a Sarvam key (te-IN, hi-IN, en-IN)
# or, with no key at all:
pip install edge-tts && python scripts/gen_audio_edge.py
```

Order the app uses to speak: recorded clip, then Sarvam voice (if a key is set), then the browser's own voice.

### Better listening and speaking: Sarvam AI (recommended for the finale)

Put a Sarvam key in a `.env` file next to `docker-compose.yml` (copy `.env.example`):

```
SARVAM_API_KEY=your_key_here
```

Then `docker compose up --build` again. The key stays on the server (`server/`), never in the browser.

**Prove it works, in one command, before you demo.** No microphone needed:

```bash
SARVAM_API_KEY=xxxx npm run verify:sarvam            # real API: Telugu, Hindi, English
SARVAM_API_KEY=xxxx node scripts/verify-sarvam.mjs te-IN,ta-IN,kn-IN
npm run verify:sarvam:mock                           # offline wiring check against a strict mock
```

It makes Sarvam speak a farmer sentence and a phone number, feeds that audio back into Sarvam's speech
recognition, and prints PASS / WARN / FAIL with the match percentage and the latency of each step.
Then open `/#/check` in the app and look for `Voice engine: listen = cloud, speak = cloud`.
The server also exposes `GET /api/voice/selftest` (one tiny real call that proves key, model and voice
agree) and `GET /api/voice/stats` (calls made and failures, since start).

What the server does for you (all covered by tests against a strict mock of the published API):

- Uses `saaras:v4` for listening and falls back to `saaras:v3` by itself if v4 is refused.
- Sends domain "keyterms" (crop names, bank names, damage words) with each question, so recognition is biased toward words a farmer will really say. Works on `saaras:v4` only.
- Uses `bulbul:v3` for speaking; if the configured voice name is refused it retries with the API's default voice.
- Retries once on a temporary failure (429, 5xx, network). A rejected key is reported as `key-rejected`, never retried, never leaked.
- If the cloud keeps failing, the app pauses cloud voice for 90 seconds and uses the browser voice. Typing and tap cards always work.

### Free setup: Sarvam first, Groq as the backup listener

Both have free tiers, so this costs nothing for a demo:

```
SARVAM_API_KEY=...     # Sarvam's free starting credit: main listener and the voice that speaks
GROQ_API_KEY=...       # Groq's free tier: backup listener (Whisper large v3)
```

How the listening chain works: every answer goes to Sarvam first. If Sarvam fails (key rejected, busy, down,
network), the SAME audio is sent to Groq Whisper, and the farmer notices nothing. If both fail, the app falls
back to the phone's own voice recognition, then tap cards, then typing. `/api/voice/status` lists the providers
and `/api/voice/stats` counts how often each one answered and how often the backup was needed.

Honest limits of Groq: it is a general model, not built for Indian languages, so expect it to be weaker than Sarvam
on Telugu, noise and spoken numbers (not measured by us yet). Whisper can also invent text on silence ("thank you for
watching"); the server drops segments Whisper itself marks as not speech. The free tier is shared across your whole
Groq organisation (about 20 requests a minute), has no uptime guarantee, and Groq has no Telugu or Hindi voice, so
speaking still comes from Sarvam or the recorded voice pack. With only a Groq key the app listens through Groq and
speaks from the recorded pack and the phone's voice.

**Find out which listener is better for your voice (15 minutes, the only fair test):**

```bash
# 1. record 5-10 short answers on your phone, copy them to recordings/ as te-IN_crop1.m4a with te-IN_crop1.txt
#    next to each (the txt holds exactly what you said). Do a few in a noisy place.
npm run compare:stt -- --dir recordings
# 2. if Groq wins a language, try it first:   STT_PROVIDER_ORDER=groq,sarvam
npm run verify:sarvam    # also checks the Groq key and runs the same speak-then-listen loop through Groq
```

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

Reports are saved only on the device (browser localStorage). There is no database, no account and no analytics. With cloud voice ON, the short audio clip of each answer is sent through our server to Sarvam AI to be transcribed, and the spoken text is sent to be voiced. Audio is not stored by this app. With cloud voice OFF, nothing leaves the browser except what Chrome's own speech service does.

## Tech stack

React 18, Vite, Tailwind CSS, Vitest. Voice: Sarvam AI (Saaras v4 speech-to-text, Bulbul v3 text-to-speech) through a small Node server with no npm dependencies, and the browser Web Speech API as the automatic fallback. Docker for one-command start. No database.

## Project structure

```
src/config/languages.js   one entry per language
src/config/rules.js       the PMFBY facts, each marked "verify on the official website"
src/lib/                  speech (engine router), cloudVoice, endpointer, wav, parse, countdown, validate, storage
server/                   Node server: serves the app, proxies voice calls, holds the API key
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

## If the key fails

When the server starts it checks every key and prints `[setup] Sarvam speaking / Sarvam listening / Groq listening: OK or FAILED (reason)`. The same result is at `/api/voice/selftest`.

| It says | Do this |
|---|---|
| `FAILED (key-rejected 401/403)` | Key wrong, expired, or no credits. Copy it again from dashboard.sarvam.ai (starts with `sk_`). Then `docker compose up --build`. |
| `FAILED (upstream-failed)` | The server cannot reach Sarvam: check internet, try the phone hotspot. |
| No `[setup]` lines, "cloud voice: OFF" | The `.env` is not next to `docker-compose.yml`, or the lines are not `NAME=value`. |

Quotes, spaces, Windows line endings and a BOM around a key are now removed automatically.
Run `npm run verify:sarvam:all` to test listening in all 10 languages with your key.
