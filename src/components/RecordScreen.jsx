import { useEffect, useMemo, useRef, useState } from 'react';
import { collectPhrases } from '../lib/phrases.js';
import { packHash } from '../lib/audioPack.js';
import { toPackWav } from '../lib/recordPack.js';
import { makeZip } from '../lib/zip.js';

/**
 * Team tool (open /#/record): record the app's fixed sentences in a real human voice,
 * then download a zip. Unzip it into the project's public/ folder, commit, rebuild.
 * No API key and no internet needed.
 */
export default function RecordScreen() {
  const all = useMemo(() => collectPhrases(), []);
  const codes = Object.keys(all);
  const [code, setCode] = useState(codes[0]);
  const [index, setIndex] = useState(0);
  const [clips, setClips] = useState({}); // `${code}|${text}` -> Uint8Array wav
  const [recording, setRecording] = useState(false);
  const [message, setMessage] = useState('');
  const recRef = useRef(null);
  const audioRef = useRef(null);

  const phrases = all[code].phrases;
  const text = phrases[Math.min(index, phrases.length - 1)];
  const key = `${code}|${text}`;
  const doneCount = phrases.filter((t) => clips[`${code}|${t}`]).length;

  useEffect(() => () => audioRef.current?.pause(), []);

  async function start() {
    setMessage('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true },
      });
      const rec = new MediaRecorder(stream);
      const chunks = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          const ctx = new Ctx();
          const decoded = await ctx.decodeAudioData(await new Blob(chunks).arrayBuffer());
          await ctx.close();
          const wav = toPackWav(decoded.getChannelData(0), decoded.sampleRate);
          if (!wav) {
            setMessage('Nothing heard. Move closer and try again.');
            return;
          }
          setClips((c) => ({ ...c, [key]: wav }));
        } catch {
          setMessage('Could not read that recording. Try again.');
        }
      };
      recRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setMessage('Microphone blocked. Allow it in the browser and use https or localhost.');
    }
  }

  function stop() {
    setRecording(false);
    try {
      recRef.current?.stop();
    } catch {
      // Ignore stop errors.
    }
  }

  function play() {
    const wav = clips[key];
    if (!wav) return;
    audioRef.current?.pause();
    audioRef.current = new Audio(URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })));
    audioRef.current.play().catch(() => {});
  }

  function download() {
    const entries = phrases
      .filter((t) => clips[`${code}|${t}`])
      .map((t) => ({ name: `audio/${code}/${packHash(t)}.wav`, data: clips[`${code}|${t}`] }));
    entries.push({
      name: 'README.txt',
      data: new TextEncoder().encode(
        `Unzip this into the project's public/ folder (so you get public/audio/${code}/...).\nThen run: npm run build\n`
      ),
    });
    const url = URL.createObjectURL(makeZip(entries));
    const a = document.createElement('a');
    a.href = url;
    a.download = `voice-pack-${code}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const big = 'min-h-[60px] rounded-xl border-2 px-5 py-3 text-xl font-bold';

  return (
    <div className="space-y-4" data-testid="record-screen">
      <h2 className="text-2xl font-extrabold">Record the voice pack</h2>
      <p className="text-lg text-stone-700">
        Read each sentence slowly and clearly, in a quiet room. Phone held about a hand-width from your mouth.
      </p>
      <select
        aria-label="Language"
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          setIndex(0);
        }}
        className="min-h-[56px] w-full rounded-xl border-2 border-stone-700 bg-white px-3 text-xl"
      >
        {codes.map((c) => (
          <option key={c} value={c}>
            {all[c].name} ({c})
          </option>
        ))}
      </select>

      <p className="text-lg font-semibold">
        Sentence {Math.min(index + 1, phrases.length)} of {phrases.length} · recorded {doneCount}
        {clips[key] ? ' · this one ✓' : ''}
      </p>
      <p className="rounded-2xl border-2 border-stone-300 bg-white p-5 text-3xl font-extrabold leading-snug">{text}</p>

      {message ? <p role="alert" className="text-xl font-semibold text-red-900">{message}</p> : null}

      <div className="grid grid-cols-1 gap-3">
        {!recording ? (
          <button type="button" onClick={start} className={`${big} border-red-900 bg-red-700 text-white`}>
            ● Record
          </button>
        ) : (
          <button type="button" onClick={stop} className={`${big} border-stone-900 bg-stone-900 text-white`}>
            ■ Stop
          </button>
        )}
        <button type="button" disabled={!clips[key]} onClick={play} className={`${big} border-stone-700 bg-white disabled:opacity-40`}>
          ▶ Play it back
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" disabled={index === 0} onClick={() => setIndex((i) => i - 1)} className={`${big} border-stone-700 bg-white disabled:opacity-40`}>
            ← Previous
          </button>
          <button type="button" disabled={index >= phrases.length - 1} onClick={() => setIndex((i) => i + 1)} className={`${big} border-emerald-950 bg-emerald-800 text-white disabled:opacity-40`}>
            Next →
          </button>
        </div>
        <button type="button" disabled={doneCount === 0} onClick={download} className={`${big} border-emerald-950 bg-emerald-50 disabled:opacity-40`}>
          ⬇ Download pack (.zip)
        </button>
      </div>
    </div>
  );
}
