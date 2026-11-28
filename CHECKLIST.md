# CHECKLIST.md: tests and submission

## A. Phone test matrix (do on a real Android phone in Chrome)

Open the live https link (or localhost on a laptop). Start with `/#/check` (Voice check).

| Test | Telugu | Hindi | English |
|---|---|---|---|
| Voice check: speaking voice exists | | | |
| Voice check: "Listen test" gives a transcript | | | |
| Greeting is spoken after tapping the language | | | |
| All 8 questions in a quiet room | | | |
| All 8 questions outdoors or with noise | | | |
| Filler ("um... ninna raatri") is ignored | | | |
| Self-correction ("yesterday, no, two days ago") | | | |
| Digits and slash ("one four two slash three") | | | |
| Mobile number: 9 digits is rejected | | | |
| Yes, no and "I don't know" work | | | |
| Countdown appears and never goes negative | | | |
| Summary, call script and ways to report show | | | |
| Save, refresh, report is still there | | | |

Failure paths (any one language):

| Test | Result |
|---|---|
| Deny microphone permission: message and typed mode | |
| Airplane mode: message and typed mode | |
| No voice installed (or speech muted): text still shown | |
| Two failed answers: switches to typed mode | |
| Open over plain http by IP: microphone blocked, message shown | |

Note device, Chrome version and date for each language and copy them into the README language table.

## B. Rules gate (run on a clean clone, ideally on another machine)

1. Repo is public. Open it in a private browser window.
2. `git clone <repo>` into a new folder.
3. `docker compose up --build`
4. Open http://localhost:3000. It must show the Fasal Bima Awaaz language screen. It must not show "Welcome to nginx".
5. No `.env` file is needed. Search the repo for keys and tokens. There must be none.
6. `src/` contains our own code of about 300 lines or more. No Vite sample files remain.
7. The page's tip: ask a friend to download the code from GitHub and start it. If it works for them, it works for the organizers.

## C. Deliverables

- [ ] GitHub repo URL (public)
- [ ] YouTube URL (unlisted or public, 3:00 or less, real voice shown)
- [ ] Pitch deck PDF (text selectable; four required sections)
- [ ] Optional: live link works on a phone

## D. Pitch deck must-haves (they read the words)

- [ ] Problem and solution: who has the problem and how we solve it
- [ ] Who it is for: users and how many there could be (we state the upper bound and that the real number is unknown)
- [ ] What it depends on: voice tools, AI models, other services, and what happens if they get costly or stop
- [ ] Launch plan: how we reach first users and grow
- [ ] Honest limits and targets (not results)

## E. Submit (once only)

- [ ] Do it before 18:00 on Mon 30 Nov. The deadline is 23:59, but you cannot resubmit.
- [ ] Log in as the team owner (you). Start from "Start your submission" on the dashboard.
- [ ] Paste the GitHub, YouTube and (optional) live links; upload the deck PDF.
- [ ] Re-read every link once before pressing submit.
- [ ] Take a screenshot of the confirmation.
