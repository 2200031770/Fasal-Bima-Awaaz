"""
No-key way to make the recorded voice pack, using Microsoft Edge's free neural voices.
Run on your laptop (needs internet):
    pip install edge-tts
    node scripts/phrases.mjs          # writes scripts/phrases.json
    python scripts/gen_audio_edge.py  # writes public/audio/...
Telugu, Hindi, English, Marathi, Tamil, Kannada, Malayalam, Gujarati and Bengali have Edge voices.
Punjabi does not, so it is skipped (the app then uses its other voices for Punjabi).
Note: this uses an unofficial route to a Microsoft service. Fine for a prototype; say so if asked.
"""
import asyncio, json, os, sys
import edge_tts

VOICES = {
    "te-IN": "te-IN-ShrutiNeural", "hi-IN": "hi-IN-SwaraNeural", "en-IN": "en-IN-NeerjaNeural",
    "mr-IN": "mr-IN-AarohiNeural", "ta-IN": "ta-IN-PallaviNeural", "kn-IN": "kn-IN-SapnaNeural",
    "ml-IN": "ml-IN-SobhanaNeural", "gu-IN": "gu-IN-DhwaniNeural", "bn-IN": "bn-IN-TanishaaNeural",
}

def pack_hash(text: str) -> str:
    h = 0x811C9DC5
    for b in text.strip().encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return format(h, "08x")

async def main():
    wanted = (sys.argv[1] if len(sys.argv) > 1 else "te-IN,hi-IN,en-IN").split(",")
    phrases = json.load(open("scripts/phrases.json", encoding="utf-8"))
    root = "public/audio"
    os.makedirs(root, exist_ok=True)
    mf = os.path.join(root, "manifest.json")
    manifest = json.load(open(mf)) if os.path.exists(mf) else {}
    made = failed = 0
    for lang in wanted:
        if lang not in VOICES or lang not in phrases:
            print("skip", lang); continue
        os.makedirs(os.path.join(root, lang), exist_ok=True)
        manifest.setdefault(lang, {})
        for text in phrases[lang]["phrases"]:
            h = pack_hash(text)
            path = os.path.join(root, lang, h + ".mp3")
            if h in manifest[lang] and os.path.exists(path):
                continue
            try:
                await edge_tts.Communicate(text, VOICES[lang], rate="-8%").save(path)
                if os.path.getsize(path) < 500: raise RuntimeError("audio too small")
                manifest[lang][h] = h + ".mp3"; made += 1
                print("ok  ", lang, text[:40])
            except Exception as e:
                failed += 1; print("FAIL", lang, text[:40], e)
    json.dump(manifest, open(mf, "w"), indent=1)
    print(f"done: {made} made, {failed} failed. Now commit public/audio/.")

asyncio.run(main())
