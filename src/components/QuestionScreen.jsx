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
  isLowConfidence,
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
import Banner from './Banner.jsx';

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

export default function QuestionScreen({ state, lang, dispatch, greetingPromiseRef }) {
  const qKey = currentQuestionKey(state);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [typedError, setTypedError] = useState('');

  const secure = isSecureContext();
  const recSupported = isRecognitionSupported();
  const canUseMic = secure && recSupported;
  const forceTyped = !canUseMic || Boolean(state.typedMode[qKey]);

  // Speak the question automatically when entering a new question (TTS only; mic never auto-starts).
  useEffect(() => {
    setInterimText('');
    setStatusMessage('');
    setTypedError('');
    if (!canUseMic && !state.typedMode[qKey]) {
      setErrorBanner(
        !secure ? lang.ui.errors.insecure : lang.ui.errors.unsupported
      );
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
      if (pendingGreeting) {
        await pendingGreeting;
      }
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
      return {
        ok: true,
        value: parsed,
        eventTime: evt,
        displayValue: formatWhenDisplay(parsed, lang),
      };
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
      if (!parsed.valid) {
        return { ok: false, invalidMessage: lang.ui.invalidPhone };
      }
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
      if (!parsed.valid) {
        return { ok: false, invalidMessage: lang.ui.invalidLast4 };
      }
      return {
        ok: true,
        value: parsed.value,
        displayValue: parsed.value,
        truncated: parsed.truncated,
      };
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
        setStatusMessage(lang.ui.errors['no-speech']);
        dispatch({ type: 'FAIL_ATTEMPT', key: qKey });
        await speak(lang.retry, lang.speechCode);
        return;
      }
      setStatusMessage(lang.ui.errors.aborted);
      return;
    }

    if (!result.transcript || isLowConfidence(result.confidence)) {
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

  const handleVoiceConfirm = async () => {
    if (listening) {
      stopListening();
      return;
    }
    stopSpeaking();
    setStatusMessage('');
    setInterimText('');

    const result = await listen(lang.speechCode, {
      onInterim: (txt) => setInterimText(txt),
      onListeningChange: (isOn) => setListening(isOn),
    });
    setInterimText('');

    if (result.error || !result.transcript) {
      setStatusMessage(lang.ui.confirmHint);
      return;
    }
    const yn = parseYesNo(result.transcript, lang);
    if (yn === 'yes') {
      dispatch({ type: 'CONFIRM' });
    } else if (yn === 'no') {
      dispatch({ type: 'REJECT' });
      await speak(lang.questions[qKey], lang.speechCode);
    } else {
      setStatusMessage(lang.ui.confirmHint);
      await speak(lang.confirm, lang.speechCode);
    }
  };

  const progressText = lang.ui.questionProgress
    .replace('{current}', String(state.questionIndex + 1))
    .replace('{total}', String(QUESTION_ORDER.length));

  const showCountdown = Boolean(state.answers.eventTime) && state.questionIndex > 1;

  return (
    <div className="space-y-5">
      {lang.status === 'beta' ? (
        <Banner tone="warning">{lang.ui.betaNotice}</Banner>
      ) : null}

      {showCountdown ? (
        <CountdownCard
          eventDate={state.answers.eventTime}
          lang={lang}
          onVoiceNotice={(msg) => setErrorBanner(msg)}
        />
      ) : null}

      {errorBanner ? (
        <Banner tone="error" live>
          {errorBanner}
        </Banner>
      ) : null}

      <section className="rounded-2xl border-2 border-stone-300 bg-white p-5 shadow-sm space-y-4">
        <p className="text-xl font-bold text-emerald-900">{progressText}</p>
        <h2 className="text-2xl font-extrabold leading-snug text-stone-950">
          {lang.questions[qKey]}
        </h2>

        <button
          type="button"
          onClick={() => speak(lang.questions[qKey], lang.speechCode)}
          className="min-h-[56px] w-full rounded-xl border-2 border-stone-700 bg-stone-50 px-4 py-3 text-xl font-semibold text-stone-950 hover:bg-stone-100"
        >
          {lang.ui.listenAgain}
        </button>

        {!state.pending ? (
          <div className="space-y-4 pt-1">
            {!forceTyped ? (
              <>
                <MicButton
                  listening={listening}
                  disabled={!canUseMic}
                  tapLabel={lang.ui.tapToSpeak}
                  listeningLabel={lang.ui.listening}
                  onClick={handleVoiceAnswer}
                />
                {interimText ? (
                  <p
                    aria-live="polite"
                    className="rounded-xl bg-stone-100 px-4 py-3 text-xl italic text-stone-900"
                  >
                    {interimText}
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'ENABLE_TYPED_MODE', key: qKey })}
                  className="min-h-[56px] w-full rounded-xl border-2 border-stone-500 bg-white px-4 py-3 text-xl font-semibold text-stone-900 hover:bg-stone-100"
                >
                  {lang.ui.typeInstead}
                </button>
              </>
            ) : (
              <TypedInput
                questionKey={qKey}
                submitLabel={lang.ui.submitTyped}
                micLabel={lang.ui.useMicInstead}
                canUseMic={canUseMic}
                errorText={typedError}
                onSubmit={handleTypedSubmit}
                onUseMic={() => dispatch({ type: 'DISABLE_TYPED_MODE', key: qKey })}
              />
            )}
          </div>
        ) : (
          <div className="space-y-4 rounded-2xl border-2 border-emerald-800 bg-emerald-50 p-4">
            <p className="text-xl font-semibold text-stone-800">
              {lang.ui.understoodLabel}
            </p>
            <p className="break-words text-3xl font-extrabold text-stone-950">
              {state.pending.displayValue}
            </p>
            {state.pending.truncated ? (
              <p className="text-xl font-medium text-amber-950">
                {lang.ui.truncatedLast4Note}
              </p>
            ) : null}
            <p className="text-xl font-medium text-stone-900">{lang.confirm}</p>

            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => dispatch({ type: 'CONFIRM' })}
                className="min-h-[64px] w-full rounded-xl border-2 border-emerald-950 bg-emerald-800 px-5 py-3 text-xl font-bold text-white hover:bg-emerald-900"
              >
                {lang.ui.confirmYes}
              </button>
              <button
                type="button"
                onClick={async () => {
                  dispatch({ type: 'REJECT' });
                  await speak(lang.questions[qKey], lang.speechCode);
                }}
                className="min-h-[64px] w-full rounded-xl border-2 border-red-900 bg-white px-5 py-3 text-xl font-bold text-red-950 hover:bg-red-50"
              >
                {lang.ui.confirmNo}
              </button>
              {canUseMic ? (
                <MicButton
                  listening={listening}
                  disabled={false}
                  tapLabel={lang.ui.confirmSpeakMic}
                  listeningLabel={lang.ui.listening}
                  onClick={handleVoiceConfirm}
                />
              ) : null}
            </div>
          </div>
        )}

        {statusMessage ? (
          <p
            role="status"
            aria-live="polite"
            className="rounded-xl border-2 border-amber-700 bg-amber-50 px-4 py-3 text-xl font-semibold text-amber-950"
          >
            {statusMessage}
          </p>
        ) : null}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => dispatch({ type: 'BACK' })}
          className="min-h-[56px] rounded-xl border-2 border-stone-700 bg-white px-4 py-3 text-xl font-semibold text-stone-950 hover:bg-stone-100"
        >
          {lang.ui.back}
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'SKIP' })}
          className="min-h-[56px] rounded-xl border-2 border-stone-700 bg-white px-4 py-3 text-xl font-semibold text-stone-950 hover:bg-stone-100"
        >
          {lang.ui.iDontKnow}
        </button>
      </div>
    </div>
  );
}
