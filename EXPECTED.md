# EXPECTED.md: what we are going to achieve

## One sentence

A farmer speaks his crop-damage details in his own language, sees how many of the 72 hours are left, and ends with a clear summary and a script to read when he calls the official channels. The app guides him; it files nothing.

## What a judge should see in the first 30 seconds

1. `docker compose up --build`, then http://localhost:3000 shows the Fasal Bima Awaaz language screen. Not a default nginx page.
2. Tapping a language speaks a greeting.
3. A big microphone button and a question in large text.

## Acceptance tests (every item is pass or fail)

### Rules gate (any failure here can stop the build moving ahead)

| # | Test | Pass looks like |
|---|---|---|
| R1 | Repo is public | Opens in a private browser window without login |
| R2 | Fresh clone starts | `git clone`, `docker compose up --build`, no extra steps |
| R3 | Port shows our app | Host port 3000 shows the language screen, not "Welcome to nginx" |
| R4 | No secret keys needed | Starts with no `.env`; the repo contains no keys |
| R5 | Own code about 300+ lines | Hundreds of lines in `src/`; Vite sample files removed |
| R6 | Video | YouTube, unlisted or public, 3:00 or less, shows the product working |
| R7 | Deck PDF | Text, not pictures: problem and solution; users and how many; dependencies and what if they stop or get costly; launch plan |
| R8 | Submitted once | Before 30 Nov 11:59 pm |

### Product tests (P0)

| # | Test | Pass looks like |
|---|---|---|
| P1 | Language choice | Telugu, Hindi, English buttons work; greeting is spoken |
| P2 | Eight questions | Asked one at a time, in order: damage type, when, crop, plot, policy, mobile, bank name, last four digits |
| P3 | Speaking an answer | Tap mic, speak, interim text appears, final text appears |
| P4 | Read-back and confirm | Understood value shown in large text; yes confirms, no repeats |
| P5 | Fillers removed | "um... ninna... raatri" is understood as yesterday night |
| P6 | Self-correction | "yesterday, no, two days ago" gives two days ago |
| P7 | Digits | "one four two slash three" becomes 142/3; mobile must be 10 digits |
| P8 | Countdown | Starts after the "when" answer; shows hours left of 72; never negative; "Read time left" speaks it |
| P9 | Failure handling | Empty speech: retry line. After two failures: typed mode for that question |
| P10 | Permission denied | Clear message, continues in typed mode |
| P11 | No speech support or no voice | Clear message, text shown, continues in typed mode |
| P12 | Summary | All fields shown, missing ones flagged, call script, ways to report, disclaimer always visible |
| P13 | Honesty | Nowhere says a claim was filed, accepted, paid or rejected |
| P14 | Saving | Report saved on the phone, survives refresh |

### Product tests (P1, if time)

- Voice check screen (`/#/check`) shows secure-context status and what each language supports.
- Saved reports list with open and delete.
- Unit tests pass with `npm test`.
- Live link works on a phone.

## Expected results we will report (targets, not results)

These come from our Impact write-up. We have no results yet. Fill the right column after testing.

| Measure | Target | Result |
|---|---|---|
| Reports with every required detail | at least 90% | |
| Time to finish a report | under 5 minutes | |
| Farmers who can say hours left and required details | at least 8 of 10 | |
| Spoken answers recognised correctly (te, hi, en, on a real phone, outdoors) | at least 80% | |

If we only test with team and family, say so in the deck. Do not call it a farmer study.

## Honest limitations to state (video, README and deck)

- Telugu and Hindi wording is a draft and needs a native-speaker check.
- Browser speech recognition quality varies, and Chrome's speech service may process audio on remote servers.
- Beta languages are not verified.
- Rules differ by state and change; the facts in `rules.js` must be checked on the official PMFBY website.
- Prototype only. The app does not submit anything to an insurer.

## Done means

- The rules gate (R1 to R8) all pass.
- P1 to P14 pass, or the failure is listed in the README under Known limitations.
- The video shows real voice, not typing only.
- The final report from the agent has no unexplained "NOT VERIFIED" items.
