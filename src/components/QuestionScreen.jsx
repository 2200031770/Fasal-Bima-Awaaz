import { useEffect, useState } from 'react';
import { QUESTION_ORDER, currentQuestionKey } from '../flow/flowReducer.js';
import {
  applySelfCorrection,
  parseCrop,
  parseDamage,
  parseLast4,
  parsePhone,
  parsePlot,
  parsePolicy,
  parseWhen,
  parseYesNo,
  removeFillers,
} from '../lib/parse.js';
import { eventTime } from '../lib/countdown.js';
import {
  isRecognitionSupported,
  isSecureContext,
  listen,
  speak,
  spokenDigits,
  stopListening,
  stopSpeaking,
} from '../lib/speech.js';
import { validateNonEmpty } from '../lib/validate.js';
import MicButton from './MicButton.jsx';
import TypedInput from './TypedInput.jsx';
import CountdownCard from './CountdownCard.jsx';

const DIGIT_READBACK_KEYS = new Set(['plot', 'policy', 'phone', 'bankLast4']);

function formatWhenDisplay(parsedWhen, lang) {
  if (!parsedWhen) return '';
  const labels = lang.ui.summary.whenLabels;
  const dayLabel =
    parsedWhen.dayOffset === 0
      ? labels.today
      : parsedWhen.dayOffset === 1
      ? labels.yesterday
      : labels.twoDaysAgo;
  if (!parsedWhen.hour) return dayLabel;
  const period =
    parsedWhen.hour === 8
      ? labels.morning
      : parsedWhen.hour === 14
      ? labels.afternoon
      : parsedWhen.hour === 18
      ? labels.evening
      : labels.night;
  return `${dayLabel}, ${period}`;
}

function formatDamageDisplay(code, lang) {
  if (!code) return '';
  return lang.ui.summary.damageLabels[code] || code;
}

/** Dot progress indicator: ● ● ○ ○ ○ */
function ProgressDots({ current, total }) {
  return (
    <div className="flex items-center justify-center gap-2 py-1" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`inline-block rounded-full transition-all ${
            i < current
              ? 'h-3 w-3 bg-emerald-800'
              : i === current
              ? 'h-4 w-4 bg-emerald-600'
              : 'h-3 w-3 bg-stone-300'
          }`}
        />
      ))}
    </div>
  );
}

export default function QuestionScreen({ state, lang, dispatch, greetingPromiseRef }) {
  const qKey = currentQuestionKey(state);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [typedError, setTypedError] = useState('');
  const [noSpeechCount, setNoSpeechCount] = useState(0);
  const [showTyped, setShowTyped] = useState(false);

  const secure = isSecureContext();
  const recSupported = isRecognitionSupported();
  const canUseMic = secure && recSupported;
  const forceTyped = !canUseMic || Boolean(state.typedMode[qKey]) || showTyped;

  // Speak question on new qKey; never auto-start mic.
  useEffect(() => {
    setInterimText('');
    setStatusMessage('');
    setTypedError('');
    setNoSpeechCount(0);
    setShowTyped(false);
    if (!canUseMic && !state.typedMode[qKey]) {
      setErrorBanner(!secure ? lang.ui.errors.insecure : lang.ui.errors.unsupported);
    } else {
      setErrorBanner('');
    }

    let cancelled = false;
    const text = lang.questions[qKey];
    const pendingGreeting = greetingPromiseRef?.current;
    if (greetingPromiseRef) {
      greetingPromiseRef.current = null;
    }

    async function speakPrompt() {
      if (pendingGreeting) await pendingGreeting;
      if (cancelled) return;
      const res = await speak(text, lang.speechCode);
      if (cancelled) return;
      if (!res.spoken && res.reason === 'no-voice') {
        setErrorBanner(lang.ui.errors['no-voice']);
      }
    }
    speakPrompt();

    return () => {
      cancelled = true;
      stopListening();
      stopSpeaking();
    };
  }, [qKey, lang.code]);

  const parseAnswerForQuestion = (rawText) => {
    if (qKey === 'damageType') {
      const val = parseDamage(rawText, lang);
      if (!val) return { ok: false };
      return { ok: true, value: val, displayValue: formatDamageDisplay(val, lang) };
    }
    if (qKey === 'when') {
      const parsed = parseWhen(rawText, lang);
      if (!parsed) return { ok: false };
      const evt = eventTime(parsed, new Date()).toISOString();
      return { ok: true, value: parsed, eventTime: evt, displayValue: formatWhenDisplay(parsed, lang) };
    }
    if (qKey === 'crop') {
      const val = parseCrop(rawText, lang);
      if (!val) return { ok: false };
      return { ok: true, value: val, displayValue: val };
    }
    if (qKey === 'plot') {
      const val = parsePlot(rawText, lang);
      if (!val) return { ok: false };
      return { ok: true, value: val, displayValue: val };
    }
    if (qKey === 'policy') {
      const val = parsePolicy(rawText, lang);
      if (!val) return { ok: false };
      return { ok: true, value: val, displayValue: val };
    }
    if (qKey === 'phone') {
      const parsed = parsePhone(rawText, lang);
      if (!parsed.valid) return { ok: false, invalidMessage: lang.ui.invalidPhone };
      return { ok: true, value: parsed.value, displayValue: parsed.value };
    }
    if (qKey === 'bankName') {
      const cleaned = applySelfCorrection(removeFillers(rawText, lang), lang);
      const check = validateNonEmpty(cleaned, lang.ui.summary.fieldLabels.bankName);
      if (!check.valid) return { ok: false };
      return { ok: true, value: cleaned, displayValue: cleaned };
    }
    if (qKey === 'bankLast4') {
      const parsed = parseLast4(rawText, lang);
      if (!parsed.valid) return { ok: false, invalidMessage: lang.ui.invalidLast4 };
      return { ok: true, value: parsed.value, displayValue: parsed.value, truncated: parsed.truncated };
    }
    return { ok: false };
  };

  const readBackForConfirmation = async (parsed) => {
    const readValue = DIGIT_READBACK_KEYS.has(qKey)
      ? spokenDigits(parsed.displayValue)
      : parsed.displayValue;
    await speak(`${readValue}. ${lang.confirm}`, lang.speechCode);
  };

  const handleVoiceAnswer = async () => {
    if (listening) {
      stopListening();
      return;
    }
    stopSpeaking();
    setErrorBanner('');
    setStatusMessage('');
    setInterimText('');

    const result = await listen(lang.speechCode, {
      onInterim: (txt) => setInterimText(txt),
      onListeningChange: (isOn) => setListening(isOn),
    });

    setInterimText('');

    if (result.error) {
      if (
        result.error === 'not-allowed' ||
        result.error === 'unsupported' ||
        result.error === 'network' ||
        result.error === 'language-not-supported' ||
        result.error === 'audio-capture'
      ) {
        setErrorBanner(lang.ui.errors[result.error]);
        dispatch({ type: 'ENABLE_TYPED_MODE', key: qKey });
        return;
      }
      if (result.error === 'no-speech') {
        // Only count as a failure after 2 consecutive no-speech events.
        const newCount = noSpeechCount + 1;
        setNoSpeechCount(newCount);
        setStatusMessage(lang.ui.errors['no-speech']);
        if (newCount >= 2) {
          dispatch({ type: 'FAIL_ATTEMPT', key: qKey });
          setNoSpeechCount(0);
        }
        await speak(lang.retry, lang.speechCode);
        return;
      }
      setStatusMessage(lang.ui.errors.aborted);
      return;
    }

    // Reset no-speech streak on any real transcript.
    setNoSpeechCount(0);

    // Accept any non-empty transcript — confidence=0 from Chrome means unknown, not low.
    if (!result.transcript) {
      setStatusMessage(lang.ui.lowConfidenceNote);
      dispatch({ type: 'FAIL_ATTEMPT', key: qKey });
      await speak(lang.retry, lang.speechCode);
      return;
    }

    const parsed = parseAnswerForQuestion(result.transcript);
    if (!parsed.ok) {
      const msg = parsed.invalidMessage || lang.retry;
      setStatusMessage(msg);
      dispatch({ type: 'FAIL_ATTEMPT', key: qKey });
      await speak(msg, lang.speechCode);
      return;
    }

    dispatch({
      type: 'ANSWER',
      raw: result.transcript,
      value: parsed.value,
      displayValue: parsed.displayValue,
      eventTime: parsed.eventTime,
      truncated: parsed.truncated,
    });
    await readBackForConfirmation(parsed);
  };

  const handleTypedSubmit = async (rawValue) => {
    const trimmed = String(rawValue || '').trim();
    if (!trimmed) {
      setTypedError(lang.ui.emptyTyped);
      return;
    }
    const parsed = parseAnswerForQuestion(trimmed);
    if (!parsed.ok) {
      setTypedError(parsed.invalidMessage || lang.ui.emptyTyped);
      return;
    }
    setTypedError('');
    dispatch({
      type: 'ANSWER',
      raw: trimmed,
      value: parsed.value,
      displayValue: parsed.displayValue,
      eventTime: parsed.eventTime,
      truncated: parsed.truncated,
    });
    await readBackForConfirmation(parsed);
  };

  const showCountdown = Boolean(state.answers.eventTime) && state.questionIndex > 1;
  const total = QUESTION_ORDER.length;
  const current = state.questionIndex;

  return (
    <div className="flex flex-col gap-4">
      {/* Countdown only if we know the event time */}
      {showCountdown ? (
        <CountdownCard
          eventDate={state.answers.eventTime}
          lang={lang}
          onVoiceNotice={(msg) => setErrorBanner(msg)}
        />
      ) : null}

      {/* Error banner */}
      {errorBanner ? (
        <p
          role="alert"
          aria-live="assertive"
          className="rounded-xl border-2 border-red-700 bg-red-50 px-4 py-3 text-xl font-semibold text-red-950"
        >
          {errorBanner}
        </p>
      ) : null}

      {/* Question card */}
      {!state.pending ? (
        <section className="rounded-2xl border-2 border-stone-200 bg-white p-5 shadow-sm flex flex-col gap-4">
          {/* Progress dots */}
          <ProgressDots current={current} total={total} />

          {/* Question text */}
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-2xl font-extrabold leading-snug text-stone-950 flex-1">
              {lang.questions[qKey]}
            </h2>
            {/* Small speaker icon to replay question */}
            <button
              type="button"
              aria-label={lang.ui.listenAgain}
              onClick={() => speak(lang.questions[qKey], lang.speechCode)}
              className="shrink-0 mt-1 rounded-xl border-2 border-stone-300 bg-stone-50 p-3 text-2xl hover:bg-stone-100"
            >
              🔊
            </button>
          </div>

          {/* Interim speech text while listening */}
          {listening && interimText ? (
            <p
              aria-live="polite"
              className="rounded-xl bg-emerald-50 px-4 py-3 text-xl italic text-emerald-900 text-center"
            >
              {interimText}
            </p>
          ) : null}

          {/* Status / retry message */}
          {statusMessage ? (
            <p
              role="status"
              aria-live="polite"
              className="rounded-xl border-2 border-amber-600 bg-amber-50 px-4 py-3 text-xl font-semibold text-amber-950"
            >
              {statusMessage}
            </p>
          ) : null}

          {/* Input area */}
          {!forceTyped ? (
            <MicButton
              listening={listening}
              disabled={!canUseMic}
              tapLabel={lang.ui.tapToSpeak}
              listeningLabel={lang.ui.listening}
              onClick={handleVoiceAnswer}
            />
          ) : (
            <TypedInput
              questionKey={qKey}
              submitLabel={lang.ui.submitTyped}
              micLabel={lang.ui.useMicInstead}
              canUseMic={canUseMic}
              errorText={typedError}
              onSubmit={handleTypedSubmit}
              onUseMic={() => {
                dispatch({ type: 'DISABLE_TYPED_MODE', key: qKey });
                setShowTyped(false);
              }}
            />
          )}

          {/* Type-instead link (only shown when mic is active) */}
          {!forceTyped && canUseMic && !listening ? (
            <button
              type="button"
              onClick={() => setShowTyped(true)}
              className="text-xl text-stone-500 underline underline-offset-2 hover:text-stone-800 text-center py-1"
            >
              {lang.ui.typeInstead}
            </button>
          ) : null}
        </section>
      ) : (
        /* ── Confirmation card ── */
        <section className="rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-5 shadow-sm flex flex-col gap-4">
          <p className="text-xl font-semibold text-stone-700 text-center">{lang.ui.understoodLabel}</p>
          <p className="break-words text-4xl font-extrabold text-emerald-950 text-center leading-tight">
            {state.pending.displayValue}
          </p>
          {state.pending.truncated ? (
            <p className="text-xl font-medium text-amber-900 text-center">
              {lang.ui.truncatedLast4Note}
            </p>
          ) : null}
          <p className="text-xl font-medium text-stone-800 text-center">{lang.confirm}</p>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => dispatch({ type: 'CONFIRM' })}
              className="min-h-[68px] w-full rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-3 text-2xl font-bold text-white hover:bg-emerald-700 active:scale-95 transition-transform"
            >
              {lang.ui.confirmYes}
            </button>
            <button
              type="button"
              onClick={async () => {
                dispatch({ type: 'REJECT' });
                await speak(lang.questions[qKey], lang.speechCode);
              }}
              className="min-h-[68px] w-full rounded-2xl border-2 border-red-800 bg-white px-5 py-3 text-2xl font-bold text-red-900 hover:bg-red-50 active:scale-95 transition-transform"
            >
              {lang.ui.confirmNo}
            </button>
          </div>
        </section>
      )}

      {/* Nav row: Back + Skip as small text links */}
      {!state.pending ? (
        <div className="flex items-center justify-between px-1 pb-2">
          <button
            type="button"
            onClick={() => dispatch({ type: 'BACK' })}
            className="min-h-[48px] px-4 py-2 text-xl text-stone-600 underline underline-offset-2 hover:text-stone-900"
          >
            {lang.ui.back}
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: 'SKIP' })}
            className="min-h-[48px] px-4 py-2 text-xl text-stone-500 underline underline-offset-2 hover:text-stone-800"
          >
            {lang.ui.iDontKnow}
          </button>
        </div>
      ) : null}
    </div>
  );
}
