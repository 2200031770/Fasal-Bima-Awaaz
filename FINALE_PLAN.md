# UPDATE 12 Dec (read this first)

What changed since the 6 Dec plan (all covered by `npm test`, 115 tests):
- Sarvam calls re-checked against the published API reference: speech model now `saaras:v4` with automatic fallback to `saaras:v3`; one request field the API does not list was removed; voice-name and model errors now retry safely; keyterm biasing per question; one retry on temporary failures; client timeout so a hung call cannot freeze the screen.
- Cloud listening no longer goes deaf when a phone leaves the audio meter suspended (it records "blind" and lets Sarvam decide).
- New: Proof pack on the summary screen (photos, location, time-stamped share message). This is the answer to "why not call 14447".
- New: `npm run verify:sarvam` (speaks, listens, scores, prices a run) and `GET /api/voice/selftest`.
- See `JUDGING.md` for honest scores and `FINALE_PITCH.md` for the pitch and jury answers.

## Tonight, in this order (about 90 minutes)

1. Put your key in `.env`. Run `npm run verify:sarvam`. Anything FAIL or WARN: read the detail column, fix, run again.
2. Put `GROQ_API_KEY` in `.env` too (free backup listener). Run `npm run compare:stt -- --dir recordings` with 5 to 10 real recordings of your own voice (see README, "Free setup"). Keep the winner first.
3. Run `npm run audio:sarvam` (about 100 sentences, a few rupees), listen to a few Telugu and Hindi clips, then `npm run build` and commit `public/audio/`.
4. `docker compose up --build`. Open `/#/check`; it must say listen = cloud, speak = cloud. Open `/api/voice/selftest`; it must say `"ok":true`.
5. Put it on an https link (any host that runs the Dockerfile) and test on a real Android phone: Telugu, Hindi, English, once in airplane mode, once with background noise. Write down what failed.
6. Record a 60-second backup video of a clean run. Charge devices. Set up a phone hotspot.

## Tomorrow (Sun 13 Dec)

- Check-in 7:45 to 8:00, Gate 6. Bring ticket, photo ID, laptop and charger, headphones with mic.
- In the 5-hour sprint: no new features. Only fix what the phone test found. Re-run `npm run verify:sarvam` on the venue network. Rehearse the pitch 3 times with a timer.
- If the venue Wi-Fi is bad: hotspot. If Sarvam fails live: the app drops to the browser voice, then tap cards. Say so calmly; do not apologise.

---

# FINALE_PLAN.md: Round 4 (final)

Written 6 Dec. Finale is on campus 13 Dec (from the dashboard timeline in earlier notes: check it still says so).
This plan is honest about what is built, what is verified, and what is still open.

## 0. Things only you can find out (do these first, 15 minutes)

1. Read the Round 3 / Round 4 rules on the dashboard. The Round 2 rule "no keys, no network calls" may NOT apply now.
   The app works either way (no key = browser voice), but you must know: is a key allowed, is a live link needed,
   is it a live pitch or a recorded one, how long, what is judged (impact, tech, demo, business)?
2. Get a Sarvam key (dashboard.sarvam.ai). Check the free credit balance. Put it in `.env`.
3. Test on YOUR phone over https (Vercel/Render link). Microphone does not work on plain http.

## 1. What changed in the code (done)

- `server/` Node server: serves the app, proxies /api/stt and /api/tts to Sarvam, key stays server-side,
  rate limit per IP, size limits, TTS cache, safe error messages.
- `src/lib/cloudVoice.js`: records the mic, detects when the farmer stops talking, converts to 16 kHz WAV,
  sends to /api/stt. Plays Sarvam voice for questions. Caches audio. Pauses itself for 90 s after 2 failures.
- `src/lib/speech.js`: same API as before. Routes to cloud if ready, else the old browser engine.
- Dockerfile is now a single Node container (nginx removed). Still `docker compose up --build` on port 3000.
- 77 automated tests pass (includes server, endpointing, WAV, fallback routing).

## 2. What is NOT verified (be honest in the pitch, and fix before 13 Dec)

- Never run against the real Sarvam API (no key here). Tested only against a fake Sarvam. First real run may need
  small fixes: speaker name, STT model name, response field names.
- Never run in a real browser here. MediaRecorder, the silence detector thresholds, and audio playback are
  untested on a real phone. This is the biggest risk. Test Telugu, Hindi, English on a basic Android in a noisy place.
- Docker was not run here (no Docker in my sandbox). Run `docker compose up --build` yourself.
- Digits read-back ("1, 4, 2") with Sarvam voice in Telugu: unknown how it sounds. Listen and adjust.
- No live partial text while speaking in cloud mode (browser mode had it). The mic turns red, text appears after.

## 3. Day plan (7 Dec to 12 Dec)

| Day | Goal | Done when |
|---|---|---|
| Sun 7 | Real key, real phone | `/#/check` shows cloud/cloud. One full run in English works on phone. |
| Mon 8 | Telugu + Hindi quality | Each of 8 questions works 3 times in a row per language. Fix thresholds, speaker, pace. |
| Tue 9 | Fail-safes | Wrong key, airplane mode, denied mic, noisy room all end in typed mode with a clear message. |
| Wed 10 | Deploy + fresh clone | https link works. Friend runs `git clone` + docker compose on another machine. |
| Thu 11 | Pitch + demo | 3-minute story rehearsed 5 times. Offline backup video recorded. |
| Fri 12 | Freeze | No new features. Charge devices, print notes, test venue wifi plan (phone hotspot). |

## 4. What wins a top-5 slot (my honest view)

Everyone will have a voice demo. What separates teams: a real, sharp user, proof you tested with that user,
and a business answer. So, ranked by value per hour:

1. Test with 2 or 3 real farmers or farm families (your relatives, a village visit, a krishi call).
   Record one 20-second clip with permission. One real quote beats ten slides.
2. Verify the PMFBY rules per state with the official site and say "verified on <date>". Wrong facts kill trust.
3. Make the demo bulletproof: one language you have tested 20 times, a pre-recorded backup, hotspot ready.
4. Have a number story: farmers insured, claims lost to late notice (say what is unknown), cost per farmer
   for voice (Sarvam credits per report, calculate it), who pays (banks, insurers, agri-NGOs, FPOs).
5. Say clearly what it does not do (it files nothing). Judges trust honest limits.

Not worth your time before 13 Dec: more languages, fancy UI, extra features, WhatsApp/IVR integrations.
Mention IVR and WhatsApp as the roadmap (farmers with basic phones can call a number), do not build them now.

## 5. Risks

| Risk | Fallback |
|---|---|
| Venue wifi is bad | Phone hotspot; browser voice fallback; pre-recorded video |
| Sarvam credits run out or key rejected | App auto-falls back to browser voice; also keep a second key or check balance daily |
| Real-key surprises (API field names) | Day 1 test; server logs the exact upstream error |
| Mic permission blocked | Typed mode works; say so in the demo |
| Judges ask "why not just Google voice?" | Show side by side Telugu transcript, cloud vs browser, on the same sentence. Test this before claiming it. |


---

# Failure analysis (added after testing in a real Chromium, 6 Dec)

Design rule: no single thing is allowed to stop a farmer from finishing. Speaking and answering each have
their own chain of fallbacks.

## Speaking (the app talks)
1. Recorded clip from public/audio (needs nothing: no phone voice, no internet, no key)
2. Sarvam voice through the server (only if a key is set and working)
3. The phone's own voice (only if installed)
4. Nothing audible: the question is still on screen in big text

## Answering (the farmer replies)
1. Voice through Sarvam (key set) or through Chrome's speech service
2. Tap cards for the 3 choice questions, always visible under the mic (new)
3. Typing / number keypad for the rest, after 2 failed voice tries or by tap

## If X happens, what does the farmer get?
| If this happens | Result | Tested? |
|---|---|---|
| Phone has no Telugu/Hindi voice | Recorded clips play, app still talks | Yes, in Chromium with 0 voices (test tones, not real speech) |
| Chrome speech service fails or no internet | Tap cards and typing finish all 8 questions | Yes, full 8-question run reached the summary |
| No API key | Everything above still works | Yes |
| Wrong or expired API key | Server returns a safe error, app drops to browser voice | Yes (against fake Sarvam) |
| Sarvam is slow or down | 1 retry, then pauses cloud for 90 s, falls back | Unit tests; not timed on a real network |
| Mic permission denied | Typed / tap mode with a message | Existing tests; not re-run on a phone |
| Cloud listening works | Mic -> silence detection -> 16 kHz WAV -> server -> transcript -> confirm screen | Yes, real Chromium with a fake microphone file |
| Audio pack not generated yet | App skips it and uses voices 2-3 above | Yes (manifest missing handled) |

## Still NOT proven (only a real phone and a real key can show this)
1. Real Sarvam responses and real audio quality (I used a fake Sarvam).
2. The recorded pack itself: the files do not exist until you run the generator once.
   Until then the phone-without-Telugu-voice case is still silent. This is the first thing to do.
3. Real speech in a noisy field: the silence detector was tested with synthetic audio only.
4. Real Telugu accuracy of Sarvam vs Chrome. Test the same sentence in both and keep the winner.
5. iPhone Safari: not tested at all. Android Chrome is the target.
6. Docker build on your machine.

## Order of work (updates section 3 above)
1. Generate the pack: `python scripts/gen_audio_edge.py` (no key) or `npm run audio:sarvam` (with key). Listen to every
   Telugu and Hindi clip. Re-record any that sound wrong. Commit public/audio/.
2. Put it on a real Android phone over https and run all 8 questions in airplane mode. It must finish.
3. Then turn on the Sarvam key and compare listening quality.
