# PITCH_DECK.md: slide text for the PDF

The judges read the words, not the pictures. Keep every key point as text. Use these as slides, one heading per slide. Facts and sources are listed in README.md. Check every number before export. About 7 slides.

---

## Slide 1: Fasal Bima Awaaz

A voice-first helper that gets a farmer ready to report crop damage within the 72-hour insurance window.

- Theme: Livelihoods and small business
- Team: [TEAM NAME] ([NAME 1], [NAME 2])
- Built for India Runs on Voice, Round 2
- Prototype status: working core flow in Telugu, Hindi and English. The app guides; it does not file claims.

---

## Slide 2: Problem and solution

**Who has the problem:** a small farmer whose insured crop was just damaged by hail, flooding or a landslide.

**What goes wrong:** Under the crop insurance scheme (PMFBY), local damage like this must be reported within 72 hours, or the claim can be rejected. The report needs the farmer's name, plot survey number, crop, policy or application number, mobile number and bank details. A farmer who reads little, standing in a damaged field and under stress, cannot easily fill a form or remember all of this. Farmers in Osmanabad believe claims were denied on the technicality of late notice.

**Our solution:** The farmer speaks. The app asks eight questions out loud, one at a time, reads each answer back for confirmation, shows a countdown of the hours left, and ends with a summary and a short script to read when he calls the official channels (Crop Insurance app, toll-free 14447, bank, agriculture office).

**What it does not do:** it does not file or track a claim.

---

## Slide 3: Why voice

- The farmer can talk; typing a form in a crisis is the hard part.
- Many farmers read little, so a screen-first product excludes them.
- Typing is only a backup when speech recognition fails.
- Telugu, Hindi and English work fully; other Indian languages are listed as Beta.

---

## Slide 4: Who it is for and how many

- Upper bound: about 2.4 crore farmers were insured under PMFBY in Kharif 2026.
- Only farmers hit by local damage (hail, flooding, landslide) need the 72-hour report in a given season. We do not have a reliable figure for that, so we do not claim a market size.
- First users: small and marginal farmers who read little or find phone forms hard, and the family members who help them.
- Possible secondary users, unverified: bank staff and agriculture office staff who receive calls.
- Context: parliament data shows individual farm-level claims rejected or denied rose from about 93,000 in 2017-18 to over 9 lakh in 2019-20. The data does not give reasons, so late reporting is only one possible cause, and the figures are old.

---

## Slide 5: What it depends on, and what happens if it stops or gets costly

| Dependency | Today | If it stops or gets costly |
|---|---|---|
| Browser speech recognition and speech output (Chrome Web Speech API) | Free, no keys. Chrome's speech service may process audio on remote servers. | Typed mode already works. Speech sits behind one function, `listen(languageCode)`, so it can be swapped for another engine (for example Whisper through a small backend, or a government language platform such as BHASHINI, which we would need to evaluate). |
| Speech quality for Indian languages | Varies by language and phone; models often struggle with Indian languages | Beta labels; read-back and confirmation on every answer; typed fallback |
| Voices installed on the phone | Varies by device | The app shows the text and continues |
| Internet | Needed for Chrome's recognition | Typed mode works |
| PMFBY rules and helpline numbers | Kept in one config file, marked "verify" | Edit one file; rules differ by state and change |
| Hosting | Static files; Docker with nginx; no server cost today | Any static host works |
| Paid AI models | None used in the prototype | Not applicable today. If we add one later, we will measure the cost per report before launch. |

---

## Slide 6: Launch plan

These are plans and assumptions, not commitments or partnerships.

1. **Weeks 1 to 2:** test with 10 to 20 farmers reached through family, a local agriculture office or a farmer group. Compare with a group preparing the same report without the app. Measure completeness, time, understanding and speech accuracy. Fix what we find.
2. **Months 1 to 3:** pilot in one district through farmer groups and agriculture extension offices during a crop season, with a native-speaker review of every language.
3. **Reach:** a link that can be shared by WhatsApp; extension staff and farmer-group leaders helping farmers who read little; a field-ready one-page guide.
4. **Growth:** more languages, only after testing each; state-specific rules once verified; official reporting integration only if an authorised channel is available.

---

## Slide 7: Honest limits and next steps

- Prototype: one core flow, tested on [DEVICES] on [DATE].
- Telugu and Hindi wording needs a native-speaker check.
- Speech recognition accuracy is unverified in Beta languages.
- Targets (not results): 90% complete reports, under 5 minutes, 8 of 10 farmers understand the countdown and required details, 80% speech accuracy.
- At the finale: build the full version, add verified state rules, more languages and measured accuracy.

---

## Export checklist

- Every slide has its key points as text. No important text inside images.
- Numbers and links match README.md Sources.
- Export as PDF. Open the PDF and check that the text can be selected.
