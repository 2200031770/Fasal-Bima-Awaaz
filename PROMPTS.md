# PROMPTS.md: prompts for your coding agents

Use these in order with your coding agent (Claude Sonnet or Gemini). The same prompts work in either.

## How to use

1. Make a new empty folder, run `git init`, open it in your agent.
2. Paste ONE prompt at a time. Do not paste the next until the report from the last one is clean.
3. After each stage run `git add . && git commit -m "<stage name>"` and `git push`. This also shows our work happened during the hackathon.
4. Use the second model only for the audit (Prompt 6). It reads the code and lists problems; paste the real ones into the building agent.
5. Never paste any real API key anywhere. We use none.
6. If a stage goes wrong, go back one commit (`git reset --hard HEAD~1`) and give a smaller prompt.

Every prompt ends with this line, which is already included below:
`End with a report: DONE, VERIFIED (exact commands and results), NOT VERIFIED (for example a real microphone), NEXT.`

---

## PROMPT 0: project brief (save as AGENTS.md, then copy to CLAUDE.md and GEMINI.md)

```
Create a file AGENTS.md in the repo root with exactly the following content, then copy it to CLAUDE.md and GEMINI.md. Do nothing else.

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

End with a report: DONE, VERIFIED, NOT VERIFIED, NEXT.
```

---

## PROMPT 1: scaffold and Docker FIRST (so the hardest rule is proven early)

```
Read AGENTS.md. Stage 1: scaffold the project and make Docker work BEFORE any features.
1. Create a Vite React project in this folder (JavaScript). Add Tailwind CSS and Vitest. Verify the Tailwind and Vite setup against current official docs before using it.
2. Delete all Vite template sample files and sample content (counter, logos, App.css, demo text).
3. Make App.jsx show a simple "Fasal Bima Awaaz" home screen: the title, one sentence of what it does, and the disclaimer "This is a guide. It does not file your claim and is not an official insurance app."
4. Add Dockerfile (multi-stage: node:20-alpine runs npm ci and npm run build; nginx:alpine serves dist), nginx.conf (listen 80, root /usr/share/nginx/html, SPA fallback to index.html), docker-compose.yml (one service "web", build ., ports "3000:80").
5. Add .gitignore (node_modules, dist, .env) and a short README.md placeholder.
6. VERIFY by running: docker compose up --build -d, then curl -s http://localhost:3000. The response must contain "Fasal Bima Awaaz" and must NOT contain "Welcome to nginx". Then docker compose down. If Docker is unavailable on this machine, say so under NOT VERIFIED and also run npm run build and npm run preview to check the build.
7. Run npm run build and npm test (add one trivial test so the runner works).
8. Commit.
End with a report: DONE, VERIFIED (exact commands and results), NOT VERIFIED, NEXT.
```

---

## PROMPT 2: core logic with tests (no UI yet)

```
Read AGENTS.md. Stage 2: write the logic modules and unit tests. No UI in this stage. Language configs come in Stage 3, so in this stage use a small test fixture language object for tests.

src/lib/speech.js
- isRecognitionSupported(), isSynthesisSupported(), isSecureContext check.
- getVoiceFor(speechCode): wait up to 2 s for the "voiceschanged" event; prefer an exact lang match, then the same primary language; return null if none.
- speak(text, speechCode): cancel any current speech, rate 0.9; return a Promise that resolves {spoken: true} on end or {spoken: false, reason: "no-voice" | "unsupported"}.
- spokenDigits(str): digits separated by spaces and commas so the voice reads them one by one.
- listen(speechCode, {silenceMs: 5000, maxMs: 15000, onInterim}): returns a Promise of {transcript, confidence, error}. Use continuous=false and interimResults=true. If a session ends with an EMPTY result before silenceMs has passed, restart it (maximum 2 restarts). A non-empty final result ends the answer. error is one of "not-allowed", "unsupported", "no-speech", "network", "audio-capture", "language-not-supported", "aborted". Only one recognizer at a time; guard against a double start. Confidence 0 means unknown (not low); treat 0 < confidence < 0.5 as low. Export stopListening(). Document in comments: a pause may end a session early; the app cannot fully control this.
- The "listening" state is true only between onstart and onend.

src/lib/parse.js (pure functions, each with unit tests)
- normalize(text, lang): Unicode NFC, lowercase Latin, strip punctuation but keep combining marks.
- removeFillers(text, lang): remove whole-word fillers from the language config plus Latin patterns like u+h+, u+m+, h+m+; collapse repeated consecutive words.
- applySelfCorrection(text, lang): if a correction marker (English "no", "I mean", "sorry"; Hindi "nahi", "नहीं"; Telugu "kaadu", "కాదు") appears followed by more words, keep only the words after the LAST marker. Never apply this to the yes/no confirmation.
- toDigits(text, lang): convert Devanagari (०-९) and Telugu (౦-౯) numerals to ASCII; convert digit words using the language digitWords plus English words; support "double 5" and "triple 5"; remove spaces between digit groups; return digits only.
- parseYesNo(text, lang): "yes" | "no" | null. Always also accept English yes/no/ok.
- parseDamage(text, lang): "hail" | "flood" | "landslide" | "other" (non-empty but unmatched) | null (empty).
- parseWhen(text, lang): {dayOffset: 0|1|2, hour: number|null}. Time of day maps morning=8, afternoon=14, evening=18, night=22. null if no day recognised.
- parseCrop(text, lang): the standard crop name if matched, else the cleaned raw text (show it for confirmation). null only if empty.
- parsePhone: toDigits; remove a leading 91 if 12 digits; valid if exactly 10 digits starting with 6 to 9.
- parseLast4: valid if exactly 4 digits (if more are spoken, take the last 4 and ask confirmation).
- Plot and policy: toDigits first; if empty, keep the cleaned text (they can contain letters) and read it back carefully.
Matching rule for every word list: whole words, case-insensitive, NFC. Never put a word in fillers if it is also a content word.

src/lib/countdown.js
- eventTime(whenParsed, now): the start of that day minus dayOffset, at the given hour; default 6 AM if no hour; never later than now.
- deadline = eventTime + 72 hours. status: "ok" (more than 12 h left), "urgent" (12 h or less), "expired" (zero or less). Never show negative numbers. formatLeft() returns for example "47 h 12 min".

src/lib/validate.js: phone, last4, non-empty helpers returning {valid, message}.
src/lib/storage.js: key "fba.reports.v1"; save, list, get, delete, deleteAll; wrap localStorage in try/catch; no crash if storage is unavailable.
src/flow/flowReducer.js: question order damageType, when, crop, plot, policy, phone, bankName, bankLast4; actions: answer, confirm, reject, skip, back, failAttempt (after 2 failures set typed mode for that question), reset. Pure and tested.

Tests (Vitest): fillers incl. native script, digit words and native numerals, "double/triple", yes/no, damage types, when and time of day, crop mapping and unknown crops, phone and last4 validation, countdown boundaries (71 h 59 min, exactly 72 h, past 72 h, default 6 AM clamped to now), storage save/list/delete, reducer transitions.
Run npm test and npm run build; fix failures. Commit.
End with a report: DONE, VERIFIED (exact commands and results), NOT VERIFIED, NEXT.
```

---

## PROMPT 3: language config (Telugu, Hindi, English)

```
Read AGENTS.md. Stage 3: write src/config/languages.js and src/config/rules.js. One entry per language so adding a language needs only a new entry.

Each entry has: code, name (own script), englishName, speechCode, status ("full" or "beta"), greeting, questions{damageType, when, crop, plot, policy, phone, bankName, bankLast4}, confirm, retry, ui{button and message strings, summary labels, disclaimer}, yes[], no[], fillers[], correctionMarkers[], digitWords{0..9: []}, when{today[], yesterday[], twoDaysAgo[]}, timeOfDay{morning[], afternoon[], evening[], night[]}, damage{hail[], flood[], landslide[]}, crops{standardName: []}.
FULL: Telugu (te, te-IN), Hindi (hi, hi-IN), English (en, en-IN).
BETA (only name, speechCode, status; reuse English text until translated): Tamil ta-IN, Kannada kn-IN, Marathi mr-IN, Bengali bn-IN, Gujarati gu-IN, Malayalam ml-IN, Punjabi pa-IN. Selecting a Beta language shows: "This language is in beta. Recognition may be less accurate. Typing is recommended."
IMPORTANT: Chrome returns te-IN and hi-IN results in NATIVE SCRIPT, often with English words in Latin letters. EVERY word list must contain native-script AND Latin/romanised forms. Normalise to NFC and compare case-insensitively on whole words. Never put a word in fillers that is also a content word (Telugu "ఈ" means "this" and is part of "ఈ రోజు" = today).
All Telugu and Hindi text below is a DRAFT. Mark every Telugu and Hindi string and word list with "// TODO: native speaker check". Write UI strings (buttons, banners, errors, summary labels, disclaimer) in English first, then Telugu and Hindi, with the TODO marker.

TELUGU
greeting: "నమస్కారం. మీ పంట నష్టం రిపోర్ట్ సిద్ధం చేయడంలో నేను సహాయం చేస్తాను."
questions: damageType "మీ పంటకు ఏమైంది? వడగళ్ల వాన, వరద, కొండచరియలు విరిగిపడటం, లేదా ఇంకేమైనా?" / when "ఇది ఎప్పుడు జరిగింది? ఈ రోజు, నిన్న, లేదా రెండు రోజుల క్రితం?" / crop "ఏ పంట నష్టపోయింది?" / plot "మీ పొలం సర్వే నంబర్ చెప్పండి." / policy "మీ పాలసీ లేదా దరఖాస్తు నంబర్ చెప్పండి." / phone "మీ మొబైల్ నంబర్ చెప్పండి." / bankName "మీ బ్యాంకు పేరు చెప్పండి." / bankLast4 "మీ ఖాతా నంబర్ చివరి నాలుగు అంకెలు చెప్పండి."
confirm: "ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి." retry: "నాకు వినిపించలేదు. దయచేసి మళ్ళీ చెప్పండి."
yes: అవును, సరే, సరైనదే, avunu, sare, yes, ok. no: కాదు, లేదు, తప్పు, kaadu, ledu, no.
fillers: అంటే, ఏంటంటే, ఏమిటంటే, ఉమ్, హ్మ్, ante, entante, aa, um, uh, hmm.
digitWords: 0 సున్నా/sunna, 1 ఒకటి/okati, 2 రెండు/rendu, 3 మూడు/moodu, 4 నాలుగు/naalugu, 5 ఐదు/aidu, 6 ఆరు/aaru, 7 ఏడు/edu, 8 ఎనిమిది/enimidi, 9 తొమ్మిది/tommidi.
when: today ఈ రోజు/ఇవాళ/నేడు/ee roju/ivala; yesterday నిన్న/ninna; twoDaysAgo రెండు రోజుల క్రితం/మొన్న/monna. timeOfDay: morning ఉదయం/పొద్దున/udayam; afternoon మధ్యాహ్నం/madhyahnam; evening సాయంత్రం/sayantram; night రాత్రి/ratri/raatri.
damage: hail వడగళ్ళు/వడగళ్ల/వడగండ్ల/vadagallu; flood వరద/వరదలు/varada; landslide కొండచరియలు/కొండ చరియలు.
crops: paddy వరి/vari/dhaan/rice; cotton పత్తి/patti; chilli మిరప/మిర్చి/mirapa/mirchi; maize మొక్కజొన్న/mokkajonna; groundnut వేరుశెనగ/verusenaga; sugarcane చెరకు/cherku; turmeric పసుపు/pasupu; redgram కంది/kandi; blackgram మినుము/minumu; greengram పెసర/pesara; jowar జొన్న/jonna; wheat గోధుమ/godhuma; chickpea శనగ/senaga; mustard ఆవాలు/avalu.

HINDI
greeting: "नमस्कार। मैं आपकी फसल के नुकसान की रिपोर्ट तैयार करने में मदद करूँगा।"
questions: damageType "आपकी फसल को क्या हुआ? ओले, बाढ़, भूस्खलन या कुछ और?" / when "यह कब हुआ? आज, कल, या परसों?" / crop "कौन सी फसल?" / plot "अपने खेत का सर्वे या खसरा नंबर बताइए।" / policy "अपना पॉलिसी या आवेदन नंबर बताइए।" / phone "अपना मोबाइल नंबर बताइए।" / bankName "अपने बैंक का नाम बताइए।" / bankLast4 "खाता नंबर के आख़िरी चार अंक बताइए।"
confirm: "क्या यह सही है? हाँ या नहीं बोलिए।" retry: "मैं सुन नहीं पाया। कृपया फिर से बोलिए।"
yes: हाँ, हां, जी, सही, ठीक है, haan, ji, sahi, theek hai, yes, ok. no: नहीं, नही, गलत, nahi, nahin, galat, no.
fillers: मतलब, अरे, matlab, arre, um, uh, hmm.
digitWords: 0 शून्य/shunya, 1 एक/ek, 2 दो/do, 3 तीन/teen, 4 चार/chaar/char, 5 पाँच/paanch/panch, 6 छह/chhe/chhah, 7 सात/saat, 8 आठ/aath, 9 नौ/nau.
when: today आज/aaj; yesterday कल/kal (treat as yesterday); twoDaysAgo परसों/parson/दो दिन पहले. timeOfDay: सुबह/subah, दोपहर/dopahar, शाम/shaam, रात/raat.
damage: hail ओले/ओला/ओलावृष्टि/ola/ole; flood बाढ़/baadh; landslide भूस्खलन/bhuskhalan.
crops: paddy धान/चावल/dhaan; cotton कपास/kapas; chilli मिर्च/mirch; maize मक्का/makka; groundnut मूंगफली/moongfali; sugarcane गन्ना/ganna; turmeric हल्दी/haldi; redgram अरहर/तूर/arhar/tur; blackgram उड़द/urad; greengram मूंग/moong; jowar ज्वार/jowar; bajra बाजरा/bajra; wheat गेहूं/gehun; chickpea चना/chana; mustard सरसों/sarson.

ENGLISH: natural equivalents, same question order and wording.

rules.js: the facts from AGENTS.md as data (72 hours, required details, ways to report, 14447), each with the note "verify on the official PMFBY website".
Add a test that every full language has every required key and that no filler word is also a content word in the same language. Run npm test. Commit.
End with a report: DONE, VERIFIED (exact commands and results), NOT VERIFIED, NEXT.
```

---

## PROMPT 4: the question flow screens

```
Read AGENTS.md. Stage 4: build the screens for the main flow using the modules from Stages 2 and 3.
1. LanguageScreen: a large button for each full language; Beta languages in a smaller list with the beta notice; small links "Voice check" (#/check) and "My reports" (#/reports). Remember the last language in localStorage. A small link "Try with demo data" fills a clearly labelled sample report ("Demo data, not a real report") and jumps to the summary. A language button stays visible on every screen. Tapping a language speaks the greeting (this counts as the user tap that allows speech).
2. QuestionScreen for the eight questions in order. For each question: show "3 of 8", the question in large text, a "Listen again" button, and one big MicButton; speak the question when the screen opens. The farmer taps the mic and speaks; show interim text live. After the final result: removeFillers, then applySelfCorrection, then the right parser. Show the understood value in LARGE text, read it back (digits one by one), speak the confirm line, show big Yes and No buttons (tap) plus a mic option to say yes or no. Yes moves on, No repeats the question, Back goes to the previous question. An "I don't know" button on every question skips it and marks it missing. Empty, "no-speech" or low-confidence: speak the retry line; after 2 failed tries on one question, switch that question to typed mode (TypedInput with the right inputMode, numeric for numbers). Invalid values (phone not valid, last 4 not 4 digits): say what is wrong and ask again.
3. After "when" is confirmed, a CountdownCard stays visible on every following screen (updates every 30 s, has a "Read time left" button).
4. Error and edge cases, each with a clear message in the chosen language, then continue in typed mode with the same questions: microphone permission denied; SpeechRecognition unsupported; no network; no speaking voice for the language (show the text); language-not-supported; audio-capture error. Never show "listening" unless the mic is really on. Never crash on empty or strange input.
Accessibility: text at least 20px, tap targets at least 56px, aria-live for status, html lang set. Verify at 360px width.
Run npm run build and npm test. Re-run the Docker check from Stage 1. Commit.
End with a report: DONE, VERIFIED (exact commands and results), NOT VERIFIED, NEXT.
```

---

## PROMPT 5: summary, saved reports, voice check

```
Read AGENTS.md. Stage 5.
1. SummaryScreen: every field (missing ones flagged); an optional typed "Your name" field; an optional state dropdown (no state-specific rules are shown; only the note "Rules may differ by state"); the CountdownCard; "Read this to me" (speaks the summary in the chosen language); an English copy of the summary; a "Read this when you call" script in English and in the chosen language ("I want to report crop damage under PMFBY. Damage: ... Date: ... Crop: ... Survey number: ... Policy number: ... Mobile: ... Bank: ... last four digits: ..."); "Ways to report" with the Crop Insurance app, a tap-to-call link for 14447, bank branch, agriculture office; the lines "Take clear photos of the damage" and "Check the official PMFBY website before relying on any number or rule"; the disclaimer always visible: "This is a guide. It does not file your claim and is not an official insurance app."; if the window has passed or the damage covers a whole area: "Rules may differ or the window may have passed. Report now anyway and ask your bank or agriculture office."; buttons "Save on this phone" and "Start a new report".
2. ReportsScreen (#/reports): list saved reports (date, crop, damage type, hours left or "window may have passed"), open one, delete one, delete all. Report shape {id, createdAt, language, state, name, damageType, eventTime, crop, plot, policy, phone, bankName, bankLast4, missing[]}.
3. VoiceCheckScreen (#/check): shows secure-context status, whether SpeechRecognition and speechSynthesis exist, and for te-IN, hi-IN and en-IN whether a speaking voice exists. Buttons "Speak a test sentence" and "Listen test", which show the transcript, confidence, the digits found by toDigits, and any error. This is how we test Telugu and Hindi on a real phone first.
Run npm run build and npm test. Re-run the Docker check. Commit.
End with a report: DONE, VERIFIED (exact commands and results), NOT VERIFIED, NEXT.
```

---

## PROMPT 6: audit (give this to the OTHER model, Gemini if Claude built it)

```
You are a strict reviewer. Do NOT rewrite the project. Read AGENTS.md and the whole repo. Then check each item and answer PASS, FAIL or CANNOT TELL, with file and line for every FAIL:
1. Docker: docker-compose.yml maps host port 3000; the Dockerfile builds; the served page is our app, not "Welcome to nginx"; no env vars needed.
2. No secrets, keys or network calls anywhere in src/.
3. Own code of at least 300 lines in src/; no leftover Vite template files.
4. The eight questions are asked in order, one at a time, with read-back and yes/no.
5. Fillers are removed in Telugu, Hindi and English; no filler is also a content word.
6. Self-correction works and is not applied to yes/no.
7. Digits: Telugu and Devanagari numerals, digit words, double/triple; phone validation.
8. Countdown: never negative, default 6 AM clamped to now, status ok/urgent/expired.
9. Failure paths: permission denied, unsupported, no network, no voice, empty speech, two failures leading to typed mode.
10. Honesty: nowhere says a claim was filed, accepted, paid or rejected; the disclaimer is always visible.
11. Mobile: 360px width, text at least 20px, tap targets at least 56px, aria-live, html lang.
12. npm test and npm run build pass (run them).
Then list the 5 most serious real bugs, ranked, each with a minimal fix. Do not suggest new features.
```

---

## PROMPT 7: fix what the phone test found (fill in the brackets)

```
Read AGENTS.md. Fix ONLY these problems found on a real phone, with the smallest change each:
Device and browser: [e.g. Pixel 7, Chrome 130]
Page: [e.g. https://...vercel.app]
Problem 1: [what I did, what I expected, what happened. Paste the transcript or the Voice check output.]
Problem 2: [...]
For each: explain the cause in one sentence, fix it, add or update a unit test if it is logic, run npm test and npm run build, commit.
End with a report: DONE, VERIFIED (exact commands and results), NOT VERIFIED, NEXT.
```

---

## PROMPT 8: README and the final gate

```
Read AGENTS.md. Final stage.
1. Replace README.md with the file I give you (paste it), keeping every honest limitation.
2. Run the fresh-clone simulation: clone this repo into a new temp folder, run docker compose up --build -d, curl http://localhost:3000 (must show "Fasal Bima Awaaz", not "Welcome to nginx"), docker compose down. If Docker is unavailable, say so.
3. Run npm ci, npm test, npm run build in the temp clone.
4. Count lines of own code in src/ and report the number.
5. Search the repo for keys, tokens and .env files; report any.
6. List every string marked TODO for native-speaker review.
7. Report the full pass/fail table from EXPECTED.md R1 to R8 and P1 to P14. Mark CANNOT TELL where a real phone is needed.
End with a report: DONE, VERIFIED (exact commands and results), NOT VERIFIED, NEXT.
```
