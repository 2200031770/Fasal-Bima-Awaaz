import { useEffect, useRef, useState } from 'react';
import { QUESTION_ORDER, currentQuestionKey } from '../flow/flowReducer.js';
import { parseYesNo, toDigits } from '../lib/parse.js';
import { checkRelevance } from '../lib/relevance.js';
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
import { keepScreenAwake, releaseScreen } from '../lib/wakeLock.js';
import MicButton from './MicButton.jsx';
import TypedInput from './TypedInput.jsx';
import CountdownCard from './CountdownCard.jsx';
import DigitBoxes from './DigitBoxes.jsx';

const DIGIT_READBACK_KEYS = new Set(['plot', 'policy', 'phone', 'bankLast4']);
const IMPLICIT_CONFIRM_KEYS = new Set(['damageType', 'when', 'crop']);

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

function formatDisplayValue(qKey, value, lang) {
  if (qKey === 'damageType') return lang.ui.summary.damageLabels[value] || value;
  if (qKey === 'when') return formatWhenDisplay(value, lang);
  return String(value ?? '');
}

/**
 * Conversation-mode QuestionScreen:
 * Speak question -> 500ms -> auto-listen -> relevance gate -> voice confirmation -> next.
 */
export default function QuestionScreen({ state, lang, dispatch }) {
  const qKey = currentQuestionKey(state);
  const [orbState, setOrbState] = useState('idle'); // 'speaking' | 'listening' | 'checking' | 'idle'
  const [interimText, setInterimText] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [typedError, setTypedError] = useState('');
  const [showTyped, setShowTyped] = useState(false);
  const [autoBlocked, setAutoBlocked] = useState(false);
  const [buttonsOnlyConfirm, setButtonsOnlyConfirm] = useState(false);
  const runIdRef = useRef(0);

  const secure = isSecureContext();
  const recSupported = isRecognitionSupported();
  const canUseMic = secure && recSupported;
  const isNumeric = DIGIT_READBACK_KEYS.has(qKey);
  const forceTyped = !canUseMic || Boolean(state.typedMode[qKey]) || showTyped;

  // Keep screen awake & pause session automatically when page becomes hidden.
  useEffect(() => {
    keepScreenAwake();
    const onVisibility = () => {
      if (document.hidden) {
        stopListening();
        stopSpeaking();
        dispatch({ type: 'SET_PAUSED', paused: true });
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      stopListening();
      stopSpeaking();
      releaseScreen();
    };
  }, [dispatch]);

  const handleVoiceResult = async (result, isManualTap, myRunId) => {
    if (runIdRef.current !== myRunId) return;

    if (result.error) {
      if (
        result.error === 'not-allowed' ||
        result.error === 'language-not-supported' ||
        result.error === 'audio-capture' ||
        result.error === 'network' ||
        result.error === 'unsupported'
      ) {
        // Auto-start may be blocked on some Android phones without a fresh tap;
        // only treat as permission denied if the error repeats after a user tap.
        if (!isManualTap && (result.error === 'not-allowed' || result.error === 'aborted')) {
          setAutoBlocked(true);
          setOrbState('idle');
          return;
        }
        setErrorBanner(lang.ui.errors[result.error] || lang.ui.errors.unsupported);
        dispatch({ type: 'ENABLE_TYPED_MODE', key: qKey });
        setOrbState('idle');
        return;
      }
      if (result.error === 'no-speech' && !isManualTap) {
        setAutoBlocked(true);
        setOrbState('idle');
        return;
      }
      setStatusMessage(lang.ui.errors[result.error] || lang.retry);
      setOrbState('idle');
      return;
    }

    setOrbState('checking');
    const candidates = Array.from(
      new Set([result.transcript, ...(result.alternatives || [])].filter(Boolean))
    );

    let matched = null;
    let matchedRaw = candidates[0] || '';
    for (const cand of candidates) {
      const rel = checkRelevance(qKey, cand, lang);
      if (rel.relevant) {
        matched = rel;
        matchedRaw = cand;
        break;
      }
    }

    if (!matched) {
      dispatch({ type: 'REJECT_ANSWER', key: qKey });
      const msg = `${lang.ui.notAnAnswer} ${lang.questions[qKey]}`;
      setStatusMessage(`${lang.ui.heardPrefix} "${matchedRaw}"`);
      setOrbState('speaking');
      await speak(msg, lang.speechCode);
      if (runIdRef.current === myRunId) setOrbState('idle');
      return;
    }

    const evtIso = qKey === 'when' ? eventTime(matched.value, new Date()).toISOString() : null;
    const displayValue = formatDisplayValue(qKey, matched.value, lang);

    // Implicit confirmation for exact/high-confidence damageType, when, crop (never numbers).
    const canImplicit =
      IMPLICIT_CONFIRM_KEYS.has(qKey) &&
      !matched.needsCropConfirm &&
      (matched.exactMatch || result.confidence >= 0.7);

    if (canImplicit) {
      setOrbState('speaking');
      await speak(`${displayValue}. ${lang.ui.sayNoToChange}`, lang.speechCode);
      if (runIdRef.current !== myRunId) return;

      const ynRes = await listen(lang.speechCode, {
        silenceMs: 3000,
        maxMs: 3500,
        onListeningChange: (on) => setOrbState(on ? 'listening' : 'idle'),
      });
      if (runIdRef.current !== myRunId) return;

      const ynAlts = [ynRes.transcript, ...(ynRes.alternatives || [])].filter(Boolean);
      const saidNo = ynAlts.some((c) => parseYesNo(c, lang) === 'no');
      if (saidNo) {
        setOrbState('idle');
        return;
      }
      dispatch({
        type: 'ANSWER',
        raw: matchedRaw,
        value: matched.value,
        displayValue,
        eventTime: evtIso,
      });
      dispatch({ type: 'CONFIRM' });
      return;
    }

    dispatch({
      type: 'ANSWER',
      raw: matchedRaw,
      value: matched.value,
      displayValue,
      eventTime: evtIso,
    });
  };

  // Turn loop: speak question -> wait onend + 500ms -> auto-listen.
  useEffect(() => {
    if (state.paused || state.pending || forceTyped) return;

    const myRunId = ++runIdRef.current;
    setInterimText('');
    setStatusMessage('');
    setTypedError('');
    setAutoBlocked(false);
    setButtonsOnlyConfirm(false);

    let cancelled = false;
    async function runTurn() {
      setOrbState('speaking');
      const res = await speak(lang.questions[qKey], lang.speechCode);
      if (cancelled || runIdRef.current !== myRunId) return;

      if (!res.spoken && res.reason === 'no-voice') {
        setErrorBanner(lang.ui.errors['no-voice']);
        await new Promise((r) => setTimeout(r, 1000));
      } else {
        await new Promise((r) => setTimeout(r, 500));
      }
      if (cancelled || runIdRef.current !== myRunId) return;

      const listenRes = await listen(lang.speechCode, {
        continuous: isNumeric,
        onInterim: (txt) => setInterimText(txt),
        onListeningChange: (on) => setOrbState(on ? 'listening' : 'idle'),
      });
      if (cancelled || runIdRef.current !== myRunId) return;
      setInterimText('');
      await handleVoiceResult(listenRes, false, myRunId);
    }

    runTurn();
    return () => {
      cancelled = true;
      runIdRef.current += 1;
      stopListening();
      stopSpeaking();
    };
  }, [qKey, lang.code, state.paused, Boolean(state.pending), forceTyped]);

  // Voice confirmation loop when state.pending is set.
  useEffect(() => {
    if (!state.pending || state.paused || !canUseMic) return;
    const myRunId = ++runIdRef.current;
    let cancelled = false;

    async function runConfirm() {
      const readVal = isNumeric ? spokenDigits(state.pending.displayValue) : state.pending.displayValue;
      const prompt = `${readVal}. ${lang.confirm}`;

      for (let attempt = 0; attempt < 2; attempt += 1) {
        if (cancelled || runIdRef.current !== myRunId) return;
        setOrbState('speaking');
        await speak(prompt, lang.speechCode);
        if (cancelled || runIdRef.current !== myRunId) return;

        await new Promise((r) => setTimeout(r, 500));
        if (cancelled || runIdRef.current !== myRunId) return;

        const ynRes = await listen(lang.speechCode, {
          silenceMs: 6000,
          maxMs: 6500,
          onListeningChange: (on) => setOrbState(on ? 'listening' : 'idle'),
        });
        if (cancelled || runIdRef.current !== myRunId) return;

        const alts = [ynRes.transcript, ...(ynRes.alternatives || [])].filter(Boolean);
        for (const c of alts) {
          const yn = parseYesNo(c, lang);
          if (yn === 'yes') {
            dispatch({ type: 'CONFIRM' });
            return;
          }
          if (yn === 'no') {
            dispatch({ type: 'REJECT' });
            return;
          }
        }
      }
      // After second silence, show only the buttons (never auto-advance on silence for numbers).
      if (!cancelled && runIdRef.current === myRunId) {
        setButtonsOnlyConfirm(true);
        setOrbState('idle');
      }
    }

    runConfirm();
    return () => {
      cancelled = true;
      runIdRef.current += 1;
      stopListening();
      stopSpeaking();
    };
  }, [state.pending, state.paused, canUseMic]);

  const handleManualMicTap = async () => {
    if (orbState === 'listening') {
      stopListening();
      return;
    }
    stopSpeaking();
    setAutoBlocked(false);
    setStatusMessage('');
    const myRunId = ++runIdRef.current;
    await new Promise((r) => setTimeout(r, 120));
    const res = await listen(lang.speechCode, {
      continuous: isNumeric,
      onInterim: (txt) => setInterimText(txt),
      onListeningChange: (on) => setOrbState(on ? 'listening' : 'idle'),
    });
    setInterimText('');
    await handleVoiceResult(res, true, myRunId);
  };

  const handleTypedSubmit = async (rawValue) => {
    const trimmed = String(rawValue || '').trim();
    if (!trimmed) {
      setTypedError(lang.ui.emptyTyped);
      return;
    }
    const rel = checkRelevance(qKey, trimmed, lang);
    if (!rel.relevant) {
      setTypedError(lang.ui.notAnAnswer);
      return;
    }
    setTypedError('');
    const evtIso = qKey === 'when' ? eventTime(rel.value, new Date()).toISOString() : null;
    dispatch({
      type: 'ANSWER',
      raw: trimmed,
      value: rel.value,
      displayValue: formatDisplayValue(qKey, rel.value, lang),
      eventTime: evtIso,
    });
  };

  const total = QUESTION_ORDER.length;
  const current = state.questionIndex;
  const showCountdown = Boolean(state.answers.eventTime) && state.questionIndex > 1;

  return (
    <div className="flex flex-col gap-4">
      {/* Top progress bar + Pause/Resume */}
      <div className="flex items-center justify-between gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200">
          <div
            className="h-full bg-[#1F7A4D] transition-all"
            style={{ width: `${Math.round(((current + 1) / total) * 100)}%` }}
          />
        </div>
        <button
          type="button"
          onClick={() => dispatch({ type: 'SET_PAUSED', paused: !state.paused })}
          className="min-h-[56px] shrink-0 rounded-xl border border-[#17231C]/30 bg-[#FAFAF7] px-4 py-2 text-xl font-medium text-[#17231C]"
        >
          {state.paused ? lang.ui.resumeLabel : lang.ui.pauseLabel}
        </button>
      </div>

      {showCountdown ? (
        <CountdownCard eventDate={state.answers.eventTime} lang={lang} />
      ) : null}

      {errorBanner ? (
        <p role="alert" aria-live="assertive" className="rounded-xl bg-[#B93A26]/10 px-4 py-3 text-xl font-bold text-[#B93A26]">
          {errorBanner}
        </p>
      ) : null}

      {!state.pending ? (
        <section className="flex flex-col items-center gap-5 py-2 text-center">
          <h2 className="text-3xl font-bold leading-snug text-[#17231C]">
            {lang.questions[qKey]}
          </h2>

          {qKey === 'phone' || qKey === 'bankLast4' ? (
            <DigitBoxes
              count={qKey === 'phone' ? 10 : 4}
              digits={toDigits(interimText, lang)}
              active={orbState === 'listening'}
            />
          ) : null}

          {interimText ? (
            <p aria-live="polite" className="rounded-xl bg-[#F5B700]/20 px-4 py-3 text-xl italic text-[#17231C]">
              {interimText}
            </p>
          ) : null}

          {statusMessage ? (
            <p role="status" aria-live="polite" className="rounded-xl bg-[#F5B700]/20 px-4 py-3 text-xl font-medium text-[#17231C]">
              {statusMessage}
            </p>
          ) : null}

          {!forceTyped ? (
            <MicButton
              listening={orbState === 'listening'}
              orbState={orbState}
              disabled={!canUseMic || state.paused}
              tapLabel={autoBlocked ? lang.ui.tapToSpeak : lang.ui.tapToSpeak}
              listeningLabel={lang.ui.listening}
              onClick={handleManualMicTap}
            />
          ) : (
            <div className="w-full text-left">
              <TypedInput
                questionKey={qKey}
                lang={lang}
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
            </div>
          )}

          {!forceTyped && canUseMic && orbState !== 'listening' ? (
            <button
              type="button"
              onClick={() => setShowTyped(true)}
              className="min-h-[56px] px-4 py-2 text-xl font-medium text-[#17231C] underline underline-offset-4"
            >
              {lang.ui.typeInstead}
            </button>
          ) : null}
        </section>
      ) : (
        <section className="flex flex-col gap-5 py-4 text-center">
          <p className="text-xl font-medium text-[#17231C]/70">{lang.ui.understoodLabel}</p>
          <p className="break-words text-4xl font-bold text-[#17231C]">
            {state.pending.displayValue}
          </p>
          {!buttonsOnlyConfirm ? (
            <p className="text-xl font-medium text-[#17231C]">{lang.confirm}</p>
          ) : null}

          <div className="grid grid-cols-2 gap-4 pt-2">
            <button
              type="button"
              onClick={() => dispatch({ type: 'CONFIRM' })}
              className="flex min-h-[72px] items-center justify-center gap-2 rounded-2xl bg-[#1F7A4D] px-5 py-4 text-2xl font-bold text-[#FAFAF7]"
            >
              ✓ {lang.ui.confirmYes}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'REJECT' })}
              className="flex min-h-[72px] items-center justify-center gap-2 rounded-2xl bg-[#B93A26] px-5 py-4 text-2xl font-bold text-[#FAFAF7]"
            >
              ✗ {lang.ui.confirmNo}
            </button>
          </div>
        </section>
      )}

      {!state.pending ? (
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => dispatch({ type: 'BACK' })}
            className="min-h-[56px] px-4 py-2 text-xl font-medium text-[#17231C] underline underline-offset-4"
          >
            {lang.ui.back}
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: 'SKIP' })}
            className="min-h-[56px] px-4 py-2 text-xl font-medium text-[#17231C] underline underline-offset-4"
          >
            {lang.ui.iDontKnow}
          </button>
        </div>
      ) : null}
    </div>
  );
}
