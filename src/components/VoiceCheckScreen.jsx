import { useEffect, useState } from 'react';
import { FULL_LANGUAGES, getLanguage } from '../config/languages.js';
import { toDigits } from '../lib/parse.js';
import {
  clearSpeechTrace,
  getSpeechTrace,
  getVoiceFor,
  getVoiceEngines,
  isRecognitionSupported,
  isSecureContext,
  isSynthesisSupported,
  listen,
  speak,
  stopListening,
  stopSpeaking,
} from '../lib/speech.js';
import { cloudStatus, getLastStt, getLastSttError, probeCloudVoice } from '../lib/cloudVoice.js';
import MicButton from './MicButton.jsx';

/** Which engine is really working, and which one answered last. Safe codes only: no keys, no provider text. */
function EngineDiagnostics() {
  const [info, setInfo] = useState(null);
  const [test, setTest] = useState(null);
  const refresh = async () => {
    await probeCloudVoice();
    try {
      const r = await fetch('/api/voice/status', { cache: 'no-store' });
      setInfo(await r.json());
    } catch {
      setInfo({ unreachable: true });
    }
  };
  useEffect(() => { refresh(); }, []);
  const runSelfTest = async () => {
    setTest('…');
    try {
      const r = await fetch('/api/voice/selftest', { cache: 'no-store' });
      const j = await r.json();
      setTest(Object.entries(j.providers || {}).map(([k, v]) => `${k}: ${v.ok ? 'OK' : `FAILED (${v.error || 'error'})`}`).join('  |  ') || JSON.stringify(j));
    } catch {
      setTest('backend not reachable');
    }
  };
  const last = getLastStt();
  const err = getLastSttError();
  const c = cloudStatus();
  const row = (k, v) => (
    <div className="flex justify-between gap-3 py-1"><dt className="text-stone-700">{k}</dt><dd className="text-right font-semibold text-stone-950">{v}</dd></div>
  );
  return (
    <section className="space-y-2 rounded-2xl border-2 border-stone-300 bg-white p-4" data-testid="engine-diagnostics">
      <h3 className="text-xl font-bold">Engines</h3>
      <dl className="text-lg">
        {row('Backend', !info ? '…' : info.unreachable ? 'NOT reachable (is npm run dev running?)' : 'reachable')}
        {row('Sarvam key', info?.keys ? (info.keys.sarvam ? 'present' : 'missing') : '-')}
        {row('Groq key', info?.keys ? (info.keys.groq ? 'present' : 'missing') : '-')}
        {row('Listening via cloud', c.stt ? (c.paused ? 'paused after errors' : 'on') : 'off (browser voice)')}
        {row('Speaking via cloud', c.tts ? 'on' : 'off (recorded clips / browser voice)')}
        {row('Last transcript by', last ? `${last.provider} ${last.model}${last.fallbackUsed ? ' (backup)' : ''} · ${last.languageCode}` : 'none yet')}
        {row('Last cloud error', err ? err.code : 'none')}
      </dl>
      <div className="flex gap-2">
        <button type="button" onClick={refresh} className="min-h-[52px] flex-1 rounded-xl border-2 border-stone-600 bg-white px-3 text-lg font-bold">Refresh</button>
        <button type="button" onClick={runSelfTest} className="min-h-[52px] flex-1 rounded-xl border-2 border-stone-600 bg-white px-3 text-lg font-bold">Test keys</button>
      </div>
      {test ? <p className="text-base text-stone-800" role="status">{test}</p> : null}
    </section>
  );
}

export default function VoiceCheckScreen({ lang, onBackHome }) {
  const [testCode, setTestCode] = useState(lang.status === 'full' ? lang.code : 'en');
  const [voicesStatus, setVoicesStatus] = useState({});
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [result, setResult] = useState(null);
  const [speakStatus, setSpeakStatus] = useState('');
  const [traceLines, setTraceLines] = useState([]);
  const [copied, setCopied] = useState(false);

  const secure = isSecureContext();
  const recSupported = isRecognitionSupported();
  const synthSupported = isSynthesisSupported();
  const engines = getVoiceEngines();
  const activeTestLang = getLanguage(testCode);

  useEffect(() => {
    let cancelled = false;
    async function checkVoices() {
      const next = {};
      for (const item of FULL_LANGUAGES) {
        const v = await getVoiceFor(item.speechCode);
        next[item.speechCode] = v ? v.name : null;
      }
      if (!cancelled) {
        setVoicesStatus(next);
      }
    }
    checkVoices();
    return () => {
      cancelled = true;
      stopListening();
      stopSpeaking();
    };
  }, []);

  const handleSpeakTest = async () => {
    setSpeakStatus('');
    const res = await speak(activeTestLang.greeting, activeTestLang.speechCode);
    setSpeakStatus(
      res.spoken
        ? `Spoken OK${res.voiceName ? ` (${res.voiceName})` : ''}`
        : `Not spoken (${res.reason})`
    );
  };

  const runListenTest = async (mode) => {
    if (listening) {
      stopListening();
      return;
    }
    stopSpeaking();
    setInterim('');
    setResult(null);
    setCopied(false);
    clearSpeechTrace();
    await new Promise((r) => setTimeout(r, 120));

    const out = await listen(activeTestLang.speechCode, {
      mode,
      // For the number test, a 10-digit number ends the test as soon as it is complete.
      isComplete: mode === 'digits' ? (t) => toDigits(t, activeTestLang).length >= 10 : undefined,
      onInterim: (txt) => setInterim(txt),
      onListeningChange: (isOn) => setListening(isOn),
    });
    setTraceLines(getSpeechTrace());

    setInterim('');
    setResult({
      transcript: out.transcript || '',
      alternatives: out.alternatives || [],
      confidence: out.confidence ?? 0,
      digits: out.transcript ? toDigits(out.transcript, activeTestLang) : '',
      error: out.error || '',
    });
  };

  const handleListenTest = () => runListenTest('short');
  const handleNumberTest = () => runListenTest('digits');

  const handleCopyTrace = async () => {
    const text = [
      `Device: ${typeof navigator !== 'undefined' ? navigator.userAgent : ''}`,
      `Language: ${activeTestLang.speechCode}`,
      `Result: ${result ? JSON.stringify(result) : '(none)'}`,
      '--- mic log ---',
      ...traceLines,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const vc = lang.ui.voiceCheck;

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-extrabold text-stone-950">{vc.title}</h2>
      <EngineDiagnostics />

      <section className="rounded-2xl border-2 border-stone-300 bg-white p-4 space-y-3">
        <p className="text-xl">
          <strong>{vc.secureContext}:</strong>{' '}
          <span>{secure ? vc.yesLabel : vc.noLabel}</span>
        </p>
        <p className="text-xl">
          <strong>{vc.recognitionSupport}:</strong>{' '}
          <span>{recSupported ? vc.yesLabel : vc.noLabel}</span>
        </p>
        <p className="text-xl">
          <strong>{vc.synthesisSupport}:</strong>{' '}
          <span>{synthSupported ? vc.yesLabel : vc.noLabel}</span>
        </p>
        <p className="text-xl">
          <strong>Voice engine:</strong>{' '}
          <span>
            listen = {engines.listen}, speak = {engines.speak}
          </span>
        </p>

        <div className="border-t-2 border-stone-200 pt-3 space-y-2">
          {FULL_LANGUAGES.map((item) => {
            const voiceName = voicesStatus[item.speechCode];
            return (
              <p key={item.code} className="text-xl">
                <strong>
                  {item.englishName} ({item.speechCode}):
                </strong>{' '}
                <span>{voiceName ? `${vc.voiceAvailable} (${voiceName})` : vc.noVoiceAvailable}</span>
              </p>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border-2 border-stone-300 bg-white p-4 space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {FULL_LANGUAGES.map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => setTestCode(item.code)}
              className={`min-h-[56px] rounded-xl border-2 px-2 py-2 text-xl font-bold ${
                testCode === item.code
                  ? 'border-emerald-950 bg-emerald-800 text-white'
                  : 'border-stone-700 bg-white text-stone-950'
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSpeakTest}
          className="min-h-[56px] w-full rounded-xl border-2 border-stone-800 bg-stone-100 px-4 py-3 text-xl font-bold text-stone-950 hover:bg-stone-200"
        >
          {vc.speakTest}
        </button>

        {speakStatus ? (
          <p role="status" aria-live="polite" className="text-xl font-semibold text-stone-900">
            {speakStatus}
          </p>
        ) : null}

        <MicButton
          listening={listening}
          disabled={!secure || !recSupported}
          tapLabel={vc.listenTest}
          listeningLabel={lang.ui.listening}
          onClick={handleListenTest}
        />

        <button
          type="button"
          onClick={handleNumberTest}
          disabled={!secure || !recSupported || listening}
          className="min-h-[56px] w-full rounded-xl border-2 border-stone-800 bg-stone-100 px-4 py-3 text-xl font-bold text-stone-950 hover:bg-stone-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {vc.numberTest}
        </button>

        {interim ? (
          <p aria-live="polite" className="rounded-xl bg-stone-100 p-3 text-xl italic">
            {interim}
          </p>
        ) : null}

        {result ? (
          <div
            aria-live="polite"
            className="space-y-2 rounded-xl border-2 border-stone-300 bg-stone-50 p-4 text-xl"
          >
            <p>
              <strong>{vc.transcriptLabel}:</strong> {result.transcript || '—'}
            </p>
            {result.alternatives && result.alternatives.length > 1 ? (
              <p>
                <strong>Alternatives:</strong> {result.alternatives.slice(1).join(' | ')}
              </p>
            ) : null}
            <p>
              <strong>{vc.confidenceLabel}:</strong> {String(result.confidence)}
            </p>
            <p>
              <strong>{vc.digitsLabel}:</strong> {result.digits || '—'}
            </p>
            <p>
              <strong>{vc.errorLabel}:</strong> {result.error || 'None'}
            </p>
          </div>
        ) : null}

        {traceLines.length > 0 ? (
          <div className="space-y-2 rounded-xl border-2 border-stone-300 bg-stone-50 p-3">
            <p className="text-xl font-bold">{vc.micLog}</p>
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-base leading-snug text-stone-900">
              {traceLines.join('\n')}
            </pre>
            <button
              type="button"
              onClick={handleCopyTrace}
              className="min-h-[56px] w-full rounded-xl border-2 border-stone-800 bg-white px-4 py-3 text-xl font-bold text-stone-950 hover:bg-stone-100"
            >
              {copied ? vc.copied : vc.copyLog}
            </button>
          </div>
        ) : null}
      </section>

      <button
        type="button"
        onClick={onBackHome}
        className="min-h-[56px] w-full rounded-xl border-2 border-stone-700 bg-white px-4 py-3 text-xl font-bold text-stone-950 hover:bg-stone-100"
      >
        {vc.backHome}
      </button>
    </div>
  );
}
