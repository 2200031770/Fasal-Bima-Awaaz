# DEMO_SCRIPT.md: the 3-minute YouTube video

Rule from the page: public or unlisted, 3 minutes or less, show the product working. Aim for 2:40 so you are safely under. The page does not say whether live voice must be shown (that FAQ answer was not visible to us), so show real voice anyway: voice is the whole product.

## Before you record

- Record in a quiet room. Do one test take to check the audio is clear.
- Use Chrome. On a laptop, `http://localhost:3000` works for the microphone (localhost counts as secure). On a phone, use the https live link.
- Record the screen with sound (OBS, the Windows Game Bar, or the phone's screen recorder).
- Decide the language for the main demo from your phone test. Use the language that works best. If Telugu works, demo Telugu. If it does not, demo Hindi or English and say so honestly in the video.
- Keep a printed or second-screen list of the sentences you will say.
- Use only demo data. Never show a real policy, phone or bank number.

## Script (about 2:40)

**0:00 to 0:20, the problem (face or voice-over, over the language screen)**
"When hail or floods damage a farmer's insured crop, he has 72 hours to report it, or the claim can be rejected. The report needs a plot number, a policy number, his phone and bank details. A farmer who reads little, standing in a damaged field, cannot fill that in. I'm [NAME], and this is Fasal Bima Awaaz."

**0:20 to 0:35, who it is for**
"It is for small farmers insured under the crop insurance scheme, PMFBY. About 2.4 crore farmers were insured last Kharif. This app guides the farmer to prepare the report by speaking. It does not file the claim."

**0:35 to 2:05, live demo (screen recording with real voice)**
1. Tap the language button. The greeting is spoken. (0:35)
2. Question 1 spoken aloud. Say: "Vadagallu padi panta paadaipoyindi" (or the Hindi or English line). The app shows what it understood and reads it back. Say yes. (0:45)
3. Question 2, when. Say it with a hesitation on purpose: "um... ninna raatri" (or "uh... yesterday night"). Show that the filler is ignored and the countdown appears: hours left of 72. (1:05)
4. Question 3, crop. Say "vari" or "paddy". It maps to Paddy. (1:20)
5. Question 4, plot number. Say digits: "one four two slash three". Show 142/3 read back digit by digit. (1:30)
6. Show ONE failure on purpose: say a mobile number with 9 digits. The app says what is wrong and asks again. Say it correctly. (1:45)
7. Show the typed fallback once: on the next question, deny speech or tap the typing option and type the answer. (1:55)
8. Open the summary: all fields, the countdown, the "read this when you call" script, the ways to report, and the disclaimer. Tap "Read this to me". (2:05)

**2:05 to 2:30, it runs with one command**
Show the terminal: `docker compose up --build`, then the browser at localhost:3000. "Anyone can run it with one command. No keys needed. The code is public on GitHub."

**2:30 to 2:45, honest limits and next**
"This is a prototype. Telugu and Hindi wording needs a native-speaker check, and speech accuracy varies by phone, so every answer is read back for confirmation. It does not submit anything to an insurer. At the finale we'll build the full version with verified state rules and more languages."

## Sentences to say (fill after your phone test)

| Question | Telugu | Hindi | English |
|---|---|---|---|
| What happened | Vadagallu padi panta paadaipoyindi | Ola girne se fasal kharab ho gayi | Hail damaged my crop |
| When | um... ninna raatri | uh... kal raat | uh... yesterday night |
| Crop | Vari | Dhaan | Paddy |
| Plot number | one four two slash three | ek chaar do slash teen | one four two slash three |
| Wrong phone (9 digits) | | | |

## If something goes wrong

- Telugu recognition is poor: use Hindi or English, and say in the video which languages were tested.
- The microphone is blocked: use localhost on a laptop. Show typed mode as the fallback.
- You are over 3:00: cut step 7 first, then the face intro.
- Do not claim anything the video did not show.

## After recording

- Watch it once with sound. Check no personal data is visible.
- Upload to YouTube as Unlisted (or Public). Open the link in a private window to confirm it plays.
- Paste the link where the submission form asks for it.
