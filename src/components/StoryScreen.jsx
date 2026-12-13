import { useEffect, useRef, useState } from 'react';
import { flowStrings } from '../config/flowStrings.js';
import { cloudListen, cloudStopListening } from '../lib/cloudVoice.js';
import { eventTime } from '../lib/countdown.js';
import { extractFromStory } from '../lib/extract.js';
import { queueClip } from '../lib/outbox.js';
import { isRecognitionSupported, listen, speak, stopListening, stopSpeaking } from '../lib/speech.js';
import { useOnline } from '../lib/useOnline.js';
import { keepScreenAwake, releaseScreen } from '../lib/wakeLock.js';
import MicButton from './MicButton.jsx';

const SEGMENT_MAX_MS = 24000; // each recording stays under Sarvam's 30 s REST limit (25 s after trimming)
const ENGINE_NAME = { sarvam: 'Sarvam', groq: 'Groq', browser: 'Browser voice', none: 'Saved, not yet written' };

/**
 * Story mode, step 3. The farmer talks as long as he wants, in pieces. Each piece is transcribed for real
 * (nothing is faked), shown in order, and can be corrected by typing. The original pieces are kept untouched
 * in `segments`; the editable text is separate.
 *
 * Phase: idle | listening | working.   With no internet the audio is stored and marked PENDING_TRANSCRIPTION.
 */
export default function StoryScreen({ state, lang, dispatch }) {
  const t = flowStrings(lang.code);
  const online = useOnline();
  const [phase, setPhase] = useState('idle');
  const [segments, setSegments] = useState(state.story.segments || []);
  const [text, setText] = useState(state.story.transcript || '');
  const [note, setNote] = useState('');
  const runRef = useRef(0);
  const textRef = useRef(text);
  textRef.current = text;

  useEffect(() => {
    keepScreenAwake();
    speak(t.storyPrompt, lang.speechCode).catch(() => {});
    return () => {
      runRef.current += 1;
      stopListening();
      cloudStopListening();
      stopSpeaking();
      releaseScreen();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const addSegment = (seg) => setSegments((cur) => [...cur, { id: `seg_${cur.length + 1}`, at: Date.now(), ...seg }]);

  const start = async () => {
    stopSpeaking();
    setNote('');
    const run = ++runRef.current;
    setPhase('listening');
    const goOffline = !online || !isRecognitionSupported();
    try {
      if (goOffline) {
        // No way to turn speech into text right now: keep the recording safely and say so.
        const r = await cloudListen(lang.speechCode, { captureOnly: true, maxMs: SEGMENT_MAX_MS, endSilenceMs: 2500, hint: 'story' });
        if (runRef.current !== run) return;
        if (r.audio) {
          const id = await queueClip({ wav: r.audio, lang: lang.speechCode, hint: 'story' });
          addSegment({ clipId: id, status: 'PENDING_TRANSCRIPTION', text: '', engine: 'none' });
          setNote(t.offlineVoice);
        } else if (r.error === 'no-speech') setNote(lang.ui.errors['no-speech']);
        else setNote(lang.ui.errors[r.error] || lang.ui.errors.aborted);
        return;
      }
      setPhase('listening');
      const r = await listen(lang.speechCode, {
        mode: 'short', hint: 'story', maxMs: SEGMENT_MAX_MS, endSilenceMs: 2500, noSpeechMs: 10000,
        onListeningChange: (on) => { if (runRef.current === run && !on) setPhase('working'); },
      });
      if (runRef.current !== run) return;
      if (r.error && r.error !== 'no-speech') {
        setNote(lang.ui.errors[r.error] || lang.ui.errors.aborted);
        return;
      }
      if (r.error === 'no-speech' || !r.transcript) {
        setNote(lang.ui.errors['no-speech']);
        return;
      }
      const m = r.meta || {};
      addSegment({ status: 'done', text: r.transcript, engine: m.engine || 'browser', model: m.model || '', fallbackUsed: Boolean(m.fallbackUsed), cloudError: m.cloudError || '' });
      setText((cur) => [cur, r.transcript].filter(Boolean).join(' '));
    } finally {
      if (runRef.current === run) setPhase('idle');
    }
  };

  const stop = () => {
    stopListening();
    cloudStopListening();
  };

  const finish = () => {
    stop();
    const clean = textRef.current.trim();
    dispatch({ type: 'STORY_SEGMENTS', segments, transcript: clean, edited: clean !== segments.filter((s) => s.text).map((s) => s.text).join(' ').trim() });
    const { fields } = extractFromStory(clean, lang);
    const when = fields.when ? eventTime(fields.when.value, new Date()).toISOString() : null;
    dispatch({ type: 'STORY_EXTRACTED', fields, transcript: clean, eventTime: when });
  };

  const pending = segments.filter((s) => s.status === 'PENDING_TRANSCRIPTION').length;
  const lastReal = [...segments].reverse().find((s) => s.engine && s.engine !== 'none');

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-3xl font-extrabold leading-snug text-stone-950">{t.storyTitle}</h2>
      <p className="text-xl text-stone-800">{t.storyPrompt}</p>

      <MicButton
        listening={phase === 'listening'}
        disabled={phase === 'working'}
        tapLabel={segments.length ? t.addMore : lang.ui.tapToSpeak}
        listeningLabel={lang.ui.listening}
        onClick={phase === 'listening' ? stop : start}
      />
      {phase === 'listening' ? (
        <button type="button" onClick={stop} className="min-h-[56px] rounded-xl border-2 border-stone-700 bg-white px-4 text-xl font-bold text-stone-950">
          ⏹ {t.stop}
        </button>
      ) : null}
      {phase === 'working' ? <p role="status" className="rounded-xl bg-sky-50 px-4 py-3 text-xl font-semibold text-sky-950">⏳ {t.working}</p> : null}
      {note ? <p role="status" className="rounded-xl border-2 border-amber-700 bg-amber-50 px-4 py-3 text-xl font-semibold text-amber-950">{note}</p> : null}

      {pending > 0 ? (
        <section className="rounded-2xl border-2 border-sky-800 bg-sky-50 p-4">
          <p className="text-xl font-bold text-sky-950">{t.pendingTitle} ({pending})</p>
          <p className="text-lg text-stone-800">{t.pendingBody}</p>
        </section>
      ) : null}

      <label className="flex flex-col gap-2">
        <span className="text-xl font-bold text-stone-900">{t.youSaid}</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          lang={lang.speechCode}
          className="w-full rounded-xl border-2 border-stone-800 bg-white px-4 py-3 text-xl text-stone-950 focus:border-emerald-800 focus:outline-none focus:ring-4 focus:ring-emerald-200"
        />
      </label>
      {lastReal ? (
        <p className="text-base text-stone-600" data-testid="engine-line">
          {ENGINE_NAME[lastReal.engine] || lastReal.engine}
          {lastReal.model ? ` · ${lastReal.model}` : ''}
          {lastReal.fallbackUsed ? ' · backup used' : ''}
        </p>
      ) : null}

      <button
        type="button"
        onClick={finish}
        disabled={phase !== 'idle' || (!text.trim() && pending === 0)}
        className="min-h-[68px] w-full rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-3 text-2xl font-bold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
      >
        ✓ {t.finished}
      </button>
      <button type="button" onClick={() => dispatch({ type: 'BACK_TO_MODE' })} className="min-h-[56px] rounded-xl px-4 py-2 text-xl font-semibold text-stone-700 underline underline-offset-4">
        {lang.ui.back}
      </button>
    </div>
  );
}
