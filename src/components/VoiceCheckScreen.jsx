import { useEffect, useState } from 'react';
import { FULL_LANGUAGES, getLanguage } from '../config/languages.js';
import { toDigits } from '../lib/parse.js';
import {
  getVoiceFor,
  isRecognitionSupported,
  isSecureContext,
  isSynthesisSupported,
  listen,
  speak,
  stopListening,
  stopSpeaking,
} from '../lib/speech.js';
import MicButton from './MicButton.jsx';

export default function VoiceCheckScreen({ lang, onBackHome }) {
  const [testCode, setTestCode] = useState(lang.status === 'full' ? lang.code : 'en');
  const [voicesStatus, setVoicesStatus] = useState({});
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [result, setResult] = useState(null);
  const [speakStatus, setSpeakStatus] = useState('');

  const secure = isSecureContext();
  const recSupported = isRecognitionSupported();
  const synthSupported = isSynthesisSupported();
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

  const handleListenTest = async () => {
    if (listening) {
      stopListening();
      return;
    }
    stopSpeaking();
    setInterim('');
    setResult(null);
    await new Promise((r) => setTimeout(r, 120));

    const out = await listen(activeTestLang.speechCode, {
      onInterim: (txt) => setInterim(txt),
      onListeningChange: (isOn) => setListening(isOn),
    });

    setInterim('');
    setResult({
      transcript: out.transcript || '',
      alternatives: out.alternatives || [],
      confidence: out.confidence ?? 0,
      digits: out.transcript ? toDigits(out.transcript, activeTestLang) : '',
      error: out.error || '',
    });
  };

  const handleCopyReport = async () => {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown';
    const lines = [
      `Device: ${ua}`,
      `Secure: ${secure}, Recognition: ${recSupported}, Synthesis: ${synthSupported}`,
      '| Language | Code | Voice |',
      '|---|---|---|',
      ...FULL_LANGUAGES.map((item) => {
        const v = voicesStatus[item.speechCode];
        return `| ${item.englishName} | ${item.speechCode} | ${v || 'none'} |`;
      }),
    ];
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(lines.join('\n'));
        setSpeakStatus('Device report copied.');
      }
    } catch {
      setSpeakStatus('Could not copy report.');
    }
  };

  const vc = lang.ui.voiceCheck;

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-extrabold text-stone-950">{vc.title}</h2>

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
      </section>

      <button
        type="button"
        onClick={handleCopyReport}
        className="min-h-[56px] w-full rounded-xl border border-[#1F7A4D] bg-[#FAFAF7] px-4 py-3 text-xl font-bold text-[#1F7A4D]"
      >
        Copy device report
      </button>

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
