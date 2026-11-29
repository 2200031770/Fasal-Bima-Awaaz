# 🌾 Fasal Bima Awaaz — फसल बीमा आवाज़

> **"Your Voice, Your Claim"** — A voice-first PWA that helps Indian farmers prepare crop-damage reports within the PMFBY 72-hour window.

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react" />
  <img src="https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-38bdf8?style=flat-square&logo=tailwindcss" />
  <img src="https://img.shields.io/badge/No_Backend-🔒-green?style=flat-square" />
  <img src="https://img.shields.io/badge/No_API_Keys-✅-brightgreen?style=flat-square" />
  <img src="https://img.shields.io/badge/Vitest-35_tests_pass-orange?style=flat-square" />
</p>

---

## 📋 Table of Contents
1. [What It Does](#-what-it-does)
2. [Why It Exists (Problem Statement)](#-why-it-exists)
3. [Features](#-features)
4. [Supported Languages](#-supported-languages)
5. [Architecture](#-architecture)
6. [Algorithm & Flow](#-algorithm--flow)
7. [Project Structure](#-project-structure)
8. [Getting Started](#-getting-started)
9. [Running with Docker](#-running-with-docker)
10. [Running Tests](#-running-tests)
11. [PMFBY Rules Reference](#-pmfby-rules-reference)
12. [Design Principles](#-design-principles)
13. [Honest Disclaimer](#-honest-disclaimer)

---

## 🎯 What It Does

**Fasal Bima Awaaz** is a Progressive Web App that helps a small Indian farmer prepare the crop-damage report required under India's **Pradhan Mantri Fasal Bima Yojana (PMFBY)** scheme. When a hailstorm, flood, or landslide damages insured crops, the farmer must report within **72 hours** or the claim can be rejected.

The app:
- **Guides** the farmer through 8 required fields using their own language
- **Speaks every question** aloud using the browser's Web Speech API
- **Accepts voice answers** — farmer just taps the mic and speaks
- **Saves the prepared report** locally on the device
- **Tells the farmer exactly where to submit** (Crop Insurance app / 14447 / bank / agriculture office)
- **Never claims to file a claim** — it only helps prepare and remember the information

---

## 🌱 Why It Exists

| Pain Point | Solution |
|---|---|
| Farmer is in the field, stressed, cannot type | **Voice-first** — one tap to speak |
| Farmer reads little / is semi-literate | **Large text (≥20px), clear icons, one action per screen** |
| Many regional languages | **14 languages** — Hindi, Telugu, Marathi, Tamil, Kannada, Bengali, Gujarati, Malayalam, Punjabi, Odia, Urdu, Bhojpuri, Chhattisgarhi, Rajasthani |
| Farmer doesn't know the 72-hour rule | **Live countdown timer** shown on every screen after event time is recorded |
| Farmer loses written notes | **Report saved locally on device**, viewable anytime |
| Farmer thinks the app filed the claim | **Honest disclaimer** on every screen, never says "claim filed" |

---

## ✨ Features

- 🎤 **Tap-to-Talk** — mic starts only on user tap (never auto-starts)
- 🔊 **Text-to-Speech** — questions spoken aloud in the chosen language
- ⏱️ **72-Hour Countdown** — live timer, turns red when < 12 hours remain
- 📋 **8-Question Flow** — damage type → when → crop → plot → policy → phone → bank name → last 4 digits
- 💾 **Offline Storage** — reports saved in `localStorage`, no backend
- 🌐 **14 Languages** — full localization, no English fallback for core strings
- ⌨️ **Typed Fallback** — keyboard input when mic is unavailable / preferred
- 🔒 **Quick-Pick Chips** — tap-able option buttons for damage type and common crop names
- 📱 **Mobile-First** — 360px wide, tap targets ≥56px, works on basic Android Chrome
- 🐳 **Docker Ready** — `docker compose up --build` → serves on port 3000

---

## 🌐 Supported Languages

| Language | Code | Speech Code | Status |
|---|---|---|---|
| English | `en` | `en-IN` | ✅ Full |
| हिन्दी (Hindi) | `hi` | `hi-IN` | ✅ Full |
| తెలుగు (Telugu) | `te` | `te-IN` | ✅ Full |
| मराठी (Marathi) | `mr` | `mr-IN` | ✅ Full |
| தமிழ் (Tamil) | `ta` | `ta-IN` | ✅ Full |
| ಕನ್ನಡ (Kannada) | `kn` | `kn-IN` | ✅ Full |
| বাংলা (Bengali) | `bn` | `bn-IN` | ✅ Full |
| ગુજરાતી (Gujarati) | `gu` | `gu-IN` | ✅ Full |
| മലയാളം (Malayalam) | `ml` | `ml-IN` | ✅ Full |
| ਪੰਜਾਬੀ (Punjabi) | `pa` | `pa-IN` | ✅ Full |
| ଓଡ଼ିଆ (Odia) | `or` | `or-IN` | ✅ Full |
| اردو (Urdu) | `ur` | `ur-IN` | ✅ Full |
| भोजपुरी (Bhojpuri) | `bh` | `hi-IN` | ✅ Full |
| Chhattisgarhi | `cg` | `hi-IN` | ✅ Full |

> **No language is marked as "beta"** — every language has full question texts, parse patterns, filler-word lists, and quick-pick chips.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        BROWSER ONLY                             │
│  No backend · No API keys · No network calls after page load    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐   dispatch()   ┌───────────────────────────┐  │
│  │   React UI   │◄──────────────►│    flowReducer (pure)     │  │
│  │  Components  │                │  state machine, 8 steps   │  │
│  └──────┬───────┘                └───────────────────────────┘  │
│         │                                                        │
│    ┌────▼──────────────────────────────────────────────────┐    │
│    │                   src/lib/                             │    │
│    │  speech.js   ─── Web Speech API (TTS + STT)           │    │
│    │  parse.js    ─── NLP: damage / when / crop / digits   │    │
│    │  relevance.js─── Answer gate: rejects off-topic text  │    │
│    │  countdown.js─── 72-hour timer logic                  │    │
│    │  validate.js ─── Phone / account digit validators      │    │
│    │  storage.js  ─── localStorage report CRUD             │    │
│    │  wakeLock.js ─── Screen-on while farmer is speaking   │    │
│    └────────────────────────────────────────────────────────┘    │
│                                                                 │
│    ┌───────────────────────────────────────────────────────┐    │
│    │                  src/config/                           │    │
│    │  languages.js ─ 14 locales (questions, parse, UI)     │    │
│    │  rules.js     ─ PMFBY facts (each marked for verify)  │    │
│    └───────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

**State Management:** Pure `useReducer` + `window.location.hash` routing — no Redux, no React Router, no context.

**Data Flow:** All state lives in the React component tree. Reports are serialized to `localStorage` only on save. No data ever leaves the device.

---

## 🔄 Algorithm & Flow

### High-Level Application Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                     APP STARTUP                                     │
│  Load saved language from localStorage → createInitialState()       │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   STEP 1: LANGUAGE SELECTION                        │
│                                                                     │
│  Show 14 language buttons in native script                          │
│  User taps language → speak() greeting in that language             │
│  dispatch(SELECT_LANGUAGE) → state.step = 'start'                   │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   STEP 2: START SCREEN                              │
│                                                                     │
│  Show: "Hold phone close, speak clearly"                            │
│  User taps START → dispatch(START_SESSION) → state.step = 'question'│
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                 STEP 3: QUESTION LOOP (8 questions)                 │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  for qKey in [damageType, when, crop, plot, policy,          │  │
│  │               phone, bankName, bankLast4]:                   │  │
│  │                                                              │  │
│  │  A) SPEAK  → TTS speaks lang.questions[qKey] aloud           │  │
│  │             orbState = 'speaking'                            │  │
│  │                                                              │  │
│  │  B) WAIT   → Orb turns green (idle). Shows "Tap to Speak"   │  │
│  │                                                              │  │
│  │  C) TAP    → User taps mic button (user gesture ✅)          │  │
│  │             listen(speechCode, { continuous: isNumeric })    │  │
│  │             orbState = 'listening' (yellow pulsing orb)      │  │
│  │                                                              │  │
│  │  D) STT    → Web Speech API → transcript + alternatives[]   │  │
│  │             interim results shown in real-time               │  │
│  │                                                              │  │
│  │  E) PARSE  → checkRelevance(qKey, transcript, lang)         │  │
│  │             ┌─ RELEVANT → dispatch(ANSWER) → pending state  │  │
│  │             └─ NOT RELEVANT → speak("try again") → go to B  │  │
│  │                                                              │  │
│  │  F) CONFIRM→ Show pending.displayValue + ✓ Yes / ✗ No       │  │
│  │             TTS speaks value for confirmation                │  │
│  │             ✓ → dispatch(CONFIRM) → next question            │  │
│  │             ✗ → dispatch(REJECT) → go to B                  │  │
│  │                                                              │  │
│  │  Fallback: "Type instead" → TypedInput + checkRelevance     │  │
│  │  Skip: dispatch(SKIP) → next question, marked as missing    │  │
│  └──────────────────────────────────────────────────────────────┘  │
└───────────────────────────────┬─────────────────────────────────────┘
                                │  all 8 answered / skipped
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   STEP 4: SUMMARY SCREEN                            │
│                                                                     │
│  Show all 8 answers with edit buttons                               │
│  Show 72-hour countdown (red if < 12 hrs)                           │
│  Show: how to submit (14447 / Crop Insurance App / bank)            │
│  "Save Report" → serialize to localStorage                          │
│  "Start New" → dispatch(RESET)                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

### Detailed Voice Recognition Algorithm

```
listen(speechCode, options)
│
├── Guard checks:
│   ├── isRecognitionSupported()? → No → return { error: 'unsupported' }
│   ├── speakingNow? → reset flag (clear deadlock)
│   └── activeRecognition || listeningNow? → return { error: 'aborted' }
│
├── Create SpeechRecognition instance
│   ├── lang = speechCode (e.g. 'hi-IN')
│   ├── interimResults = true       (show words while speaking)
│   ├── maxAlternatives = 5         (try 5 interpretations)
│   └── continuous = isNumeric      (keep listening for digits)
│
├── onstart → listeningNow = true, start silence timer (7s)
│
├── onresult(event)
│   ├── Reset silence timer on every word
│   ├── For each result:
│   │   ├── isFinal = true  → collect transcript + alternatives
│   │   │                     → settle({ transcript, alternatives, confidence })
│   │   └── isFinal = false → update interimText (shown to user in real-time)
│   └── Keep lastInterim as safety buffer
│
├── onerror(event)
│   ├── 'not-allowed'         → show error, switch to typed mode
│   ├── 'language-not-supported' → try next speechCode alternative
│   ├── 'no-speech'           → show "tap to speak" message
│   └── 'aborted'             → settle gracefully with lastInterim
│
└── onend
    ├── settled? → return
    ├── gotFinal? → return
    ├── lastInterim exists? → grace period (1.5s) → settle with interim
    ├── manualStop? → settle { error: 'aborted' }
    └── elapsed < silenceMs && restarts < 3? → restart session
```

---

### Parse & Relevance Algorithm

```
checkRelevance(questionKey, transcript, lang)
│
├── 'damageType' question
│   ├── normalize(transcript) → lowercase, remove diacritics, split words
│   ├── Match against lang.damage.hail[]  → { relevant: true, value: 'hail' }
│   ├── Match against lang.damage.flood[] → { relevant: true, value: 'flood' }
│   ├── Match against lang.damage.landslide[] → { relevant: true, value: 'landslide' }
│   ├── Match against lang.damage.other[] → { relevant: true, value: 'other' }
│   └── No match → { relevant: false }
│
├── 'when' question
│   ├── parseWhen(transcript, lang) → { dayOffset, hour }
│   ├── Checks for: today/yesterday/2 days ago (in all 14 languages)
│   ├── Checks for: morning/afternoon/evening/night time markers
│   └── Missing day word → { relevant: false }
│
├── 'crop' question
│   ├── parseCrop(transcript) → known crop lookup + fuzzy text clean
│   ├── Long generic sentences (> 4 words, no crop word) → { relevant: false }
│   └── Short answer or known crop → { relevant: true, value: cropName }
│
├── 'plot' / 'policy' questions
│   ├── toDigits(transcript) → extract digit string
│   ├── Length check: plot 1–15 chars, policy 1–20 chars
│   └── Pure filler with no digits → { relevant: false }
│
├── 'phone' question
│   ├── parsePhone(transcript) → extract 10 digits (strips +91 / 0 prefix)
│   ├── Must start with 6, 7, 8, or 9
│   └── Wrong length → { relevant: false }
│
├── 'bankLast4' question
│   ├── parseLast4(transcript) → extract exactly 4 digits
│   └── Not 4 digits → { relevant: false }
│
└── 'bankName' question
    ├── Any non-empty, non-filler text → { relevant: true, value: trimmed }
    └── Pure filler / empty → { relevant: false }
```

---

### State Machine (flowReducer)

```
States:  language → start → question (×8) → summary
                                  ↑               │
                                  └── BACK / EDIT ┘

Actions:
  SELECT_LANGUAGE  → step:'start', reset questionIndex
  START_SESSION    → step:'question'
  ANSWER           → pending = { value, displayValue }  (waits for confirm)
  CONFIRM          → save answer, questionIndex++  or  step:'summary'
  REJECT           → clear pending, stay on same question
  REJECT_ANSWER    → increment rejects[key]; after 2 rejects → typedMode[key]=true
  SKIP             → save null, mark as missing, advance
  BACK             → questionIndex-- or step:'language'
  SET_PAUSED       → paused = true/false
  ENABLE_TYPED_MODE → typedMode[key] = true
  DISABLE_TYPED_MODE → typedMode[key] = false
  RESET            → back to initial state (keep language)
  LOAD_REPORT      → step:'summary' with saved report data
  LOAD_DEMO        → step:'summary' with demo data
```

---

### 72-Hour Countdown Algorithm

```javascript
// countdown.js
eventTime(parsedWhen, now)
  → returns Date object for the event

timeLeft(eventDate, now)
  → returns { hours, minutes, seconds, expired, urgent }
  → urgent = true when < 12 hours remain (UI turns red)

// Displayed in CountdownCard
// Updates every second via setInterval
// Shows ⚠️ WARNING when urgent
// Shows EXPIRED with red background when 0
```

---

## 📁 Project Structure

```
d:\wisper\
├── src/
│   ├── main.jsx                  # React entry point, StrictMode
│   ├── App.jsx                   # Root: hash routing + state management
│   │
│   ├── config/
│   │   ├── languages.js          # 14 locales: questions, parse patterns, UI strings
│   │   └── rules.js              # PMFBY facts (each marked "verify on official site")
│   │
│   ├── lib/
│   │   ├── speech.js             # Web Speech API wrapper (TTS + STT, tap-to-talk)
│   │   ├── parse.js              # NLP parsers: damage/when/crop/digits/phone/yesno
│   │   ├── relevance.js          # Answer relevance gate for all 8 question types
│   │   ├── countdown.js          # 72-hour timer utilities
│   │   ├── validate.js           # Phone, account, string validators
│   │   ├── storage.js            # localStorage report CRUD
│   │   └── wakeLock.js           # Screen Wake Lock API (keeps screen on)
│   │
│   ├── flow/
│   │   └── flowReducer.js        # Pure state machine, 8-question flow
│   │
│   └── components/
│       ├── LanguageScreen.jsx    # 14 language picker
│       ├── StartScreen.jsx       # Pre-question briefing + START button
│       ├── QuestionScreen.jsx    # Main voice/typed question UI
│       ├── SummaryScreen.jsx     # Report summary + save + where-to-submit
│       ├── ReportsScreen.jsx     # View / share saved reports
│       ├── VoiceCheckScreen.jsx  # Mic diagnostics screen
│       ├── MicButton.jsx         # 144px orb: idle/speaking/listening/checking
│       ├── TypedInput.jsx        # Keyboard fallback input
│       ├── CountdownCard.jsx     # 72-hour countdown with urgent styling
│       ├── DigitBoxes.jsx        # Individual digit boxes for phone/account
│       └── Banner.jsx            # Disclaimer / demo / warning banners
│
├── tests/
│   ├── parse.test.js             # 14 parse function tests
│   ├── countdown.test.js         # Timer edge cases
│   ├── validate.test.js          # Validator tests
│   ├── storage.test.js           # localStorage mock tests
│   ├── relevance.test.js         # Relevance gate: all question types × languages
│   ├── quickpick.test.js         # Quick-pick labels parse in every language
│   └── languages.test.js         # Config completeness: all 14 languages
│
├── Dockerfile                    # Node build → nginx serve
├── docker-compose.yml            # Port 3000
├── nginx.conf                    # SPA routing (try_files)
├── vite.config.js                # Vitest + React plugin
├── tailwind.config.js
├── index.html                    # lang attribute, mobile viewport, CSP
└── README.md                     # This file
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Chrome / Edge (for Web Speech API)

### Local Dev Server

```bash
# Clone
git clone https://github.com/2200031770/Fasal-Bima-Awaaz.git
cd Fasal-Bima-Awaaz

# Install dependencies
npm install

# Start dev server (mic requires localhost or https)
npm run dev
# → http://localhost:3000/
```

### Production Build

```bash
npm run build
# → dist/ folder ready to serve
```

---

## 🐳 Running with Docker

```bash
docker compose up --build
# → http://localhost:3000/
```

The Docker setup uses an Nginx static server with correct SPA fallback routing.  
No environment variables, no secrets, no backend — just static files.

---

## 🧪 Running Tests

```bash
# Run all tests
npm test

# Run with verbose output
npx vitest run --reporter=verbose
```

**Current test results:**
```
Test Files  8 passed
Tests       35 passed
Duration    ~4s
```

Tests cover:
- `parse.js` — damage / when / crop / phone / digits parsers across all languages
- `validate.js` — phone, bank account, string validators
- `relevance.js` — answer gate for all 8 question types
- `languages.js` — all 14 languages have required keys, no filler/content word overlap
- `quickpick.js` — quick-pick chips parse in every language
- `countdown.js` — timer edge cases (expired, urgent, boundaries)
- `storage.js` — localStorage CRUD with mocked storage

---

## 📜 PMFBY Rules Reference

> ⚠️ Each fact below is marked for verification on the official PMFBY website at [pmfby.gov.in](https://pmfby.gov.in)

| Rule | Detail |
|---|---|
| **Report window** | Within **72 hours** of crop damage (hail / flood / landslide) |
| **Required fields** | Farmer name, survey/plot number, crop, policy/application number, mobile number, bank details |
| **Official channels** | Crop Insurance App · Toll-free **14447** · Bank branch · Agriculture office |
| **What this app does** | Helps prepare the report — does **NOT** file the claim |

---

## 🎨 Design Principles

| Principle | Implementation |
|---|---|
| **Voice first** | Every question spoken aloud; mic is the primary input |
| **Tap-to-talk only** | Mic never auto-starts — always requires user tap (Android Chrome requirement) |
| **One action per screen** | Never more than one primary CTA at a time |
| **Legible at arm's length** | Font ≥ 20px everywhere, orb button is 144px |
| **Reachable with one thumb** | All tap targets ≥ 56px height |
| **High contrast** | Field green `#1F7A4D` on cream `#FAFAF7`, red `#B93A26` for errors |
| **Honest** | Never claims to file a claim; never invents data |
| **Offline first** | No network calls after page load; works on spotty rural connections |
| **Accessible** | `aria-live` regions for status, `aria-pressed` on mic button, `html[lang]` updated per language |

---

## ⚠️ Honest Disclaimer

**Fasal Bima Awaaz does NOT file your PMFBY claim.**

This app prepares and saves your damage report information. You must still submit it through an official channel:

- 📱 **Crop Insurance App** (pmfby.gov.in)
- 📞 **Toll-free: 14447**
- 🏦 **Your bank branch**
- 🌾 **Local agriculture office**

---

## 👨‍💻 Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| React | 18 | UI framework |
| Vite | 6 | Build tool + dev server |
| Tailwind CSS | 3 | Utility-first styling |
| Vitest | latest | Unit testing |
| Web Speech API | Browser | Speech recognition + synthesis |
| localStorage | Browser | Offline report storage |
| Screen Wake Lock API | Browser | Keep screen on while speaking |

**No TypeScript. No backend. No database. No login. No analytics. No external API calls.**

---

## 📄 License

MIT — free to use, modify and distribute. If you improve it for farmers, please share back!

---

<p align="center">Built with ❤️ for Indian farmers · <strong>PMFBY 72-hour window protector</strong></p>
