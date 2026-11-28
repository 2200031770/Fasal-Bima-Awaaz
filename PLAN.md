# PLAN.md: how we get this submitted

## Goal

Submit one working voice-first prototype, a public GitHub repo, a YouTube demo (3 minutes or less) and a pitch deck PDF before **Mon 30 Nov, 11:59 pm**. We can submit only once, so nothing goes in untested.

## What the rules require (from the Round 2 build requirements)

- Public GitHub repo. `docker-compose.yml` that starts the app with one command.
- A mapped port (for example `3000:3000`) that shows our app, not a default server page.
- The app starts and shows its main screen with no secret keys. `.env.example` only if we use env vars (we use none).
- Our own code, about 300 lines or more. A starter template with small changes will not pass.
- YouTube demo: public or unlisted, 3 minutes or less, product working.
- Pitch deck PDF. They read the words, not the pictures, so key points are text. It covers: problem and solution; who it is for and how many; what it depends on and what happens if it gets costly or stops; launch plan.
- Live link: optional, small bonus.

## Decisions already made

| Decision | Choice | Why |
|---|---|---|
| Idea | Crop-insurance 72-hour reporting helper | Real, documented problem; voice fits |
| Theme | Livelihoods and small business | A farmer's crop is his income |
| Language | JavaScript, React 18 + Vite + Tailwind | Voice runs in the browser; no backend |
| Database | None (localStorage) | Fewer failure points; data stays on device |
| Speech | Browser Web Speech API, tap-to-talk | No keys, no cost; Whisper can be added later |
| Docker | nginx serving the built app, host port 3000 | Required by the rules |
| Languages | Telugu, Hindi, English full; others Beta | Only claim what we test |

## Who does what

| Task | Owner |
|---|---|
| Write code with the agent, commit after each stage | You, with Claude Sonnet and Gemini |
| Review and audit code | The second model (see PROMPTS.md, Prompt 6) |
| Test on a real phone in Telugu, Hindi, English | You |
| Fresh-clone test (the friend test) | K or a friend |
| Pitch deck text and PDF | Claude (PITCH_DECK.md) then you check facts |
| Demo video recording and YouTube upload | You (K can help) |
| Press submit | You, as team owner |

## Timeline (IST)

**Sat 28 Nov, tonight (about 1 to 1.5 hours)**
- Install Node.js (LTS), Git, VS Code, Docker Desktop.
- Create a NEW public GitHub repo. Create it now so the history shows work during the hackathon.
- Run Prompt 0 and Prompt 1. Done when `docker compose up --build` shows a "Fasal Bima Awaaz" hello screen at http://localhost:3000. Commit and push.

**Sun 29 Nov**
- Morning (2 to 3 hours of agent time): Prompts 2, 3, 4, 5. Commit after each.
- Midday: deploy to Vercel or Netlify for a free https link (also the optional live link). Open `/#/check` on your phone. Test Telugu, Hindi, English. Fill the table in README.md.
- Afternoon: Prompt 7 for anything the phone test found. Run Prompt 6 with the second model. Fix real bugs only.
- Evening: finish PITCH_DECK.md facts. Do one rough video take.

**Mon 30 Nov**
- By 12:00: feature freeze. After this, only bug fixes.
- 12:00 to 14:00: fresh-clone test on another machine (K or a friend). `git clone`, `docker compose up --build`, open the port.
- 14:00 to 16:00: record final video, upload to YouTube as unlisted. Export the deck to PDF.
- By 18:00: submit. That leaves about six hours of buffer.

## Priorities

- **P0, must work:** 8 questions by voice with typed fallback; countdown; summary; Docker one-command start; no keys.
- **P1, should work:** Voice check screen; saved reports list; unit tests; README; live link.
- **P2, only if time is left:** Beta language polish; state dropdown; extra tests.

## Cut rules (when time runs short)

Cut in this order: Beta languages, state dropdown, My Reports, unit tests beyond parse and countdown, live link. Never cut: Docker start, typed fallback, the countdown, honest disclaimers, the README.

## Risks and fallbacks

| Risk | Fallback |
|---|---|
| Telugu recognition is poor in Chrome | Demo Hindi or English, say so honestly, keep typed fallback |
| Docker Desktop will not run on the laptop | Ask K or a friend to test; or use GitHub Codespaces (has Docker, as far as I know) |
| Docker shows a default nginx page | Check the build output path in the Dockerfile; Prompt 1 includes a check |
| Agent writes a lot of broken code | Go back one commit, give smaller prompts |
| Out of time Monday | Cut list above; submit by 18:00 anyway |
| Microphone blocked on the grader's machine | Typed mode works and is shown in the README |

## Your time (estimate)

About 4 to 6 hours of your own across three days: installs and repo (1), phone testing (1 to 2), fresh-clone test (0.5), video with retakes (1 to 1.5), deck check (0.5), submit (0.25). This is an estimate and may move once you see the agent's output.
