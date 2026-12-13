# Speech accuracy benchmark

This folder is where YOU put real recordings. The repo ships none, and no accuracy numbers are claimed anywhere.

`manifest.json` is a list like:

```json
[
  { "file": "ta-IN/story-01.wav", "lang": "ta-IN", "category": "natural story",
    "reference": "நேற்று வெள்ளம் வந்து என் நெல் இரண்டு ஏக்கர் அழிந்தது",
    "expectFields": { "damageType": "flood", "crop": "Paddy" } },
  { "file": "ta-IN/phone-01.wav", "lang": "ta-IN", "category": "phone digits", "hint": "story",
    "reference": "9 8 7 6 5 4 3 2 1 0", "digits": "9876543210" }
]
```

Record at least these for each of the 10 languages, by native speakers, some of them outdoors:
natural story, crop and damage words, dates and times, spoken digits (phone / survey / policy), a self-correction,
a mixed-language sentence, background noise. Keep each clip under 25 seconds.
Have a native speaker confirm each `reference`.

Run: `npm run dev` in one terminal (key in `.env`), then `npm run benchmark:stt` in another.
A low WER but wrong `fieldHits` means the **parser** needs work; a high WER means the **speech model, recording or
vocabulary** needs work. That is the point of keeping them separate.
