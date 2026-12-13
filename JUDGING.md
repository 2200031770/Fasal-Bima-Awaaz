# JUDGING.md: honest self-assessment against the finale rubric (12 Dec 2026)

Scored the way the organiser email says it will be judged. Written to be hard on the project.
Where a score depends on something nobody has proven yet, it is given as a range with the condition.

## What is proven and what is not

Proven (automated, repeatable: `npm test`, 128 tests, plus `npm run build`):
- The server's requests match the published Sarvam API reference. Checked against a strict mock that rejects unknown fields, wrong enums, wrong voice names, bad ranges. The old code sent one field the API does not list; the mock rejects it and the new code does not send it.
- Fallbacks: model v4 refused -> v3; bad voice name -> default voice; one retry on 429/5xx/network; wrong key -> safe error, no retry loop, key never leaked.
- Client listening path with a fake microphone: records, stops on silence, sends a 16 kHz WAV with the right hint, handles a suspended audio meter ("blind" recording), blocked mic, and pauses the cloud after 2 failures.
- Backup listener: Sarvam fails (bad key, 503, down) -> the same audio goes to Groq Whisper; Groq-only mode works; Whisper's invented text on silence is dropped; both keys are never leaked. Tested against a strict mock of Groq's documented API.
- Proof pack: message text, map link, share sheet, location errors, 72-hour wording (no negative time).
- Every server endpoint works end to end (curl against the built app and the mock).

NOT proven (needs a real key, a real phone, real people):
1. No call to the real Sarvam API has been made by this code. Recognition accuracy in Telugu/Hindi is unknown. Run `npm run verify:sarvam` first thing.
2. Never run on a real phone. Microphone permission, the silence detector in a noisy field, audio playback on Android: untested.
3. The recorded voice pack (`public/audio/`) is empty. Run `npm run audio:sarvam` once and commit the files, or phones without a Telugu voice may be silent on the cloud-off path.
4. Docker build not run here. iPhone Safari not tested. No real farmer has used it.
5. Groq's real accuracy on Telugu/Hindi is unmeasured; `npm run compare:stt` measures it on your own recordings. Its free tier (about 20 requests a minute, shared by your whole Groq account) can throttle a busy demo, so it is a backup, not the main listener.
6. Telugu/Hindi wording and the Proof pack translations are drafts, not reviewed by a native speaker.

## Evaluation Round 1 (mentors, everyone, 100 points)

| Criterion | Weight | Score if tomorrow's checks pass | Score if they are skipped | Why |
|---|---|---|---|---|
| Build depth | 50 | 38 to 43 | 36 to 41 | Real logic beyond the API calls: 10-language parser (fillers, self-corrections, digit words, slash numbers), validators, noise-adaptive end-of-speech detector, WAV encoder, 72-hour countdown, state machine, three-layer fallback chains, rate limiting, TTS cache, retries, contract tests, proof pack. Deductions: it files nothing, and rules are not verified per state. |
| Live reliability | 20 | 14 to 17 | 8 to 12 | Mentors use it off-script. Fallbacks are strong (cloud -> browser -> tap cards -> typing). But "works on a real phone in a real room" has not been shown. This is the largest swing. |
| Voice-first flow | 15 | 12 to 14 | 12 to 14 | Starts listening by itself after each question, yes/no by voice, read-back, summary read aloud. Typing exists only as a backup. |
| User fit for voice | 15 | 13 to 14 | 13 to 14 | Low-literacy farmer, regional language, stressed, 72-hour clock, hands busy. Clear user and clear pain. |
| **Total** | 100 | **77 to 88** (likely about 82) | **69 to 81** (likely about 75) | |

So: 85+ is possible but not something code alone can guarantee. It needs the live-reliability points,
and those are earned only by a clean real-phone run tomorrow. Anyone promising you a sure 85 is guessing.

## Evaluation Round 2 (jury, top 15, 100 points)

| Criterion | Weight | Score | Why |
|---|---|---|---|
| Problem and market opportunity | 25 | 17 to 20 | Real, sourced, urgent. Held back because the number of farmers who actually need a 72-hour report in a season is unknown and we say so. A jury may read that as honest or as "no market size". |
| Competitive edge and adoption | 25 | 13 to 17 | The hardest question: "why not call 14447?" Our answers: speaks 10 languages and guides a stressed farmer through what the call will ask, makes the evidence (photos, location, time stamp) at the moment of loss, and the farmer arrives at the call or the bank ready. Weak spots: it files nothing, no insurer or bank partner, no distribution yet. |
| Technical depth | 25 | 17 to 21 | Server-side key, strict-contract tests, model and voice fallbacks, keyterm biasing, endpointing, offline voice pack, self-test endpoint. Held back by zero real-world accuracy data. |
| Risks and challenges | 25 | 15 to 19 | Honest limits, cost per report calculated, fallbacks for every failure. Held back by no field test and unreviewed translations. |
| **Total** | 100 | **62 to 77** (likely about 70) | |

## Odds (rough, my honest guess, not a promise)

- Make the top 15 of about 500 teams: 30 to 40% if the real-phone check passes; 15 to 20% if it is skipped or fails.
- Finish in the top 5: 10 to 15% if everything goes well. The top 5 will be decided by who has a real user quote, a clean live demo and a sharp answer to "why not 14447".
- Win: about 3%.

## The three things that move the score most (in order)

1. Run `npm run verify:sarvam` with the real key and a real Android phone test in Telugu, Hindi and English, airplane mode and noisy room included. Fix what it shows.
2. One real farmer or farm-family quote (20 seconds, with permission). Judges remember people, not features.
3. Rehearse the "why not 14447" answer and the cost number until it takes 20 seconds.
