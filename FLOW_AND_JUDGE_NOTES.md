# Flow, questionnaire, limits, and how to explain it (13 Dec finale)

## What is built vs not (be honest with judges)
| Item | Status |
|---|---|
| Language choice, phone language suggested first with a tick, farmer taps to confirm | Built (uses phone language, works offline; not IP lookup) |
| Step-by-step voice questions (8) with read-back and confirm | Built (was already there) |
| "Tell the whole story" mode, AI finds missing items | NOT built. Roadmap (see below) |
| Location + back camera photos | Built in Proof pack (capture="environment" opens the back camera) |
| Photo blur / dark / bright check, then "keep or take again" | Built, runs on phone. Thresholds untested on real field photos |
| Photo "is this really a crop" check | NOT built. Farmer is told to confirm; real check needs an image model |
| Offline: answers by tap/typing, report saved on phone, banner when no internet | Built |
| Offline first load / auto-sync when signal returns | NOT built (needs a service worker; and the app files nothing, so nothing to sync yet) |
| Spoken summary then confirm | Existing summary screen reads back; confirm before saving |
| Processing animation | Not added: the app has no real "processing" state, and animations must not be faked |

## Questionnaire (order, why, how it is checked)
1. Language (confirm suggestion). Everything after is in it.
2. What happened: hail / flood / landslide. Only these are covered for local calamity claims. Tap cards backup.
3. When: "yesterday night", "2 days ago" -> converted to a real time. Starts the 72-hour clock.
4. Crop: paddy, cotton, etc.
5. Survey / plot number: from land record. Read back digit by digit.
6. Policy or application number: read back digit by digit. Can skip (marked missing).
7. Mobile number: exactly 10 digits.
8. Bank name, then last 4 digits of account only (never the full number).
Proposed additions (not built): farmer name by voice, season (kharif/rabi), rough area affected, village/state from location.
Rule: skipped answers are listed as MISSING on the summary, never invented.

## Story mode design (roadmap)
Farmer talks freely -> speech-to-text -> run each existing parser (damage, crop, when, plot, phone...) over the whole text
-> fill what is found -> ask only the missing questions -> same confirm screen.
Rules-based first (reuses parse.js, works with no key); an LLM can be added later for messy speech.

## Technical terms, simple + how to say it
- Voice-first: the farmer speaks; typing is only backup. "He never has to read."
- Speech-to-text (STT): turns voice into words. Sarvam (cloud, Indian languages) first, Chrome's speech second.
- Text-to-speech (TTS): the app speaks questions. Recorded clips first so it works with no internet.
- Fallback chain: if one thing fails, the next takes over; nothing stops the farmer. "No single failure blocks a report."
- Offline-first: works with no signal; data lives on the phone (localStorage), nothing uploaded without a tap.
- Geolocation: phone GPS gives latitude/longitude and accuracy in metres. Saved as a map link in the proof message.
- Time-stamp: proof of WHEN he reported, important for the 72-hour rule.
- Blur detection (Laplacian variance): sharp photos have strong edges; blurry ones are smooth. We measure edge strength; low = blurry.
- Endpointing: detecting when the farmer stopped speaking so the app stops recording.
- Proxy server: our server holds the Sarvam key so it is never in the phone.
- Rate limit: stops one user from running up cost.
- PWA / service worker (roadmap): lets the app open with no internet after the first visit.
- Not an official filing: the app prepares and proves the report; farmer still files via 14447, bank or agriculture office.

---

## Update: the new farmer journey (what to show and what to say)

1. **Language**: the app suggests a language from the phone's setting, asks "Do you speak X?" in that language, and lets the farmer choose any of the 10. (IP address is not used: it says where a phone is, not what its owner speaks.)
2. **How do you want to tell us?** "Tell your story" or "Step by step". Spoken aloud.
3. **Story**: the farmer talks in pieces; real transcripts appear in order and can be corrected; the engine that heard each piece is shown.
4. **What we understood**: each value found in the story (crop, damage, when, area, survey, village, policy, phone) is shown with Correct / Change. Nothing the farmer said is asked again; nothing is guessed.
5. **Only what is missing** is asked (one question per screen, voice or tap or type, or "I don't know").
6. **At the field?** Only then: location (with accuracy) and the rear camera, with preview, retake, a blur/brightness check, and the farmer confirming the photo shows his crop.
7. **Read-back**: the whole report is read aloud (numbers digit by digit) and the farmer taps "Yes, this is correct". The app says it is saved on the phone and NOT sent to the insurance office.

Be careful what you claim on stage: accuracy per language has not been measured until you run `npm run benchmark:stt` with real recordings; photo checks only measure blur and brightness; translations are first-pass and need native review; the app files nothing.
