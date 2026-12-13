import { useEffect, useRef, useState } from 'react';
import { questionList, currentQuestionKey } from '../flow/flowReducer.js';
import { parseArea, parseVillage } from '../lib/extract.js';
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
  toDigits,
} from '../lib/parse.js';
import { eventTime } from '../lib/countdown.js';
import {
  isRecognitionSupported,
  isSecureContext,
  listen,
  speak,
  speakDigits,
  spokenDigits,
  stopListening,
  stopSpeaking,
} from '../lib/speech.js';
import { keepScreenAwake, releaseScreen } from '../lib/wakeLock.js';
import { validateNonEmpty } from '../lib/validate.js';
import MicButton from './MicButton.jsx';
import TypedInput from './TypedInput.jsx';
import QuickPicks, { CHOICE_KEYS } from './QuickPicks.jsx';
import CountdownCard from './CountdownCard.jsx';
import DigitBoxes from './DigitBoxes.jsx';

const DIGIT_READBACK_KEYS = new Set(['plot', 'policy', 'phone', 'bankLast4']);
const NUMERIC_KEYS = new Set(['plot', 'policy', 'phone', 'bankLast4']);
// Tells the speech service which words to expect (it biases recognition toward them).
const HINT_BY_KEY = { damageType: 'damage', crop: 'crop', bankName: 'bank', policy: 'policy', plot: 'plot', area: 'insurance', village: 'insurance' };
const DIGIT_TARGET = { phone: 10, bankLast4: 4 };
const FATAL_ERRORS = ['not-allowed', 'unsupported', 'network', 'language-not-supported', 'audio-capture'];
const MAX_FAILS = 3; // same threshold the reducer uses to switch a question to typing
const MAX_PARTIAL_ROUNDS = 3;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

/** Digits heard so far, shaped like the final value (for the live digit boxes). */
function liveDigitsFor(key, text, lang) {
  let d = toDigits(text || '', lang);
  if (key === 'phone') {
    if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
    else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  }
  const target = DIGIT_TARGET[key];
  return target && d.length > target ? d.slice(-target) : d;
}

/** A phone number is "complete" the moment it is valid; no need to wait for long silence. */
function completeCheckFor(key, lang) {
  if (key === 'phone') return (text) => parsePhone(text, lang).valid;
  if (key === 'bankLast4') return (text) => toDigits(text, lang).length >= 4;
  return undefined;
}

/** Dot progress indicator with screen-reader label */
function ProgressDots({ current, total, srText }) {
  return (
    <div className="flex items-center justify-center gap-2 py-1">
      <span className="sr-only">{srText}</span>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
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
  const [speaking, setSpeaking] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [typedError, setTypedError] = useState('');
  const [showTyped, setShowTyped] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);

  const secure = isSecureContext();
  const recSupported = isRecognitionSupported();
  const canUseMic = secure && recSupported;
  const typedForKey = Boolean(state.typedMode[qKey]);
  const forceTyped = !canUseMic || typedForKey || showTyped;

  // Mutable bookkeeping that must survive across awaits without re-rendering.
  const runRef = useRef(0); // bumping this cancels the turn in progress
  const noSpeechRef = useRef(0);
  const failRef = useRef(0);
  const partialRef = useRef(0);
  const carryRef = useRef(''); // digits already heard for a partly said number
  const tapTriedRef = useRef(false);
  const captureRef = useRef(null);
  const cancelRef = useRef(null);
  const latest = useRef({});
  latest.current = { forceTyped, canUseMic };

  const stale = (run) => runRef.current !== run;

  const say = async (text) => {
    setSpeaking(true);
    try {
      return await speak(text, lang.speechCode);
    } finally {
      setSpeaking(false);
    }
  };

  const cancelTurn = () => {
    runRef.current += 1;
    stopListening();
    stopSpeaking();
    setListening(false);
    setSpeaking(false);
    setInterimText('');
  };
  cancelRef.current = cancelTurn;

  // Keep the screen awake (a dimming screen can stop the microphone) and stop everything
  // when the page is hidden: the app only listens while it is open on screen.
  useEffect(() => {
    keepScreenAwake();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        cancelRef.current();
        setNeedsTap(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      releaseScreen();
    };
  }, []);

  // New question: reset, speak it, then START LISTENING BY ITSELF (hands-free).
  useEffect(() => {
    setInterimText('');
    setStatusMessage('');
    setTypedError('');
    setShowTyped(false);
    setNeedsTap(false);
    noSpeechRef.current = 0;
    failRef.current = 0;
    partialRef.current = 0;
    carryRef.current = '';
    tapTriedRef.current = false;
    if (!canUseMic && !state.typedMode[qKey]) {
      setErrorBanner(!secure ? lang.ui.errors.insecure : lang.ui.errors.unsupported);
    } else {
      setErrorBanner('');
    }

    const run = ++runRef.current;
    const text = lang.questions[qKey];
    const pendingGreeting = greetingPromiseRef?.current;
    if (greetingPromiseRef) {
      greetingPromiseRef.current = null;
    }

    (async () => {
      if (pendingGreeting) await pendingGreeting;
      if (stale(run)) return;
      const res = await say(text);
      if (stale(run)) return;
      if (!res.spoken && res.reason === 'no-voice') {
        setErrorBanner(lang.ui.errors['no-voice']);
      }
      const { forceTyped: typedNow, canUseMic: micNow } = latest.current;
      if (micNow && !typedNow) {
        await captureRef.current({ auto: true, run });
      }
    })();

    return () => {
      runRef.current += 1;
      stopListening();
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    if (qKey === 'area') {
      const a = parseArea(rawText, lang);
      return a ? { ok: true, value: a.value, displayValue: a.displayValue } : { ok: false };
    }
    if (qKey === 'village') {
      const v = parseVillage(applySelfCorrection(removeFillers(rawText, lang), lang) || rawText, lang);
      return v ? { ok: true, value: v.value, displayValue: v.displayValue } : { ok: false };
    }
    if (qKey === 'bankName') {
      const cleaned = applySelfCorrection(removeFillers(rawText, lang), lang);
      const check = validateNonEmpty(cleaned, lang.ui.summary.fieldLabels.bankName);
      // A bank name is short. A long sentence is background talk, not an answer.
      if (!check.valid || cleaned.split(' ').length > 8 || /\d/.test(cleaned)) return { ok: false };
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
    // Two separate sentences, so recorded clips can be used for each of them.
    if (DIGIT_READBACK_KEYS.has(qKey)) {
      setSpeaking(true);
      try {
        await speakDigits(parsed.displayValue, lang.speechCode, spokenDigits(parsed.displayValue));
      } finally {
        setSpeaking(false);
      }
    } else {
      await say(parsed.displayValue);
    }
    await say(lang.confirm);
  };

  /** Ask the question again and listen again (after "no" or a failed answer). */
  const askAgain = async () => {
    const run = ++runRef.current;
    await say(lang.questions[qKey]);
    if (stale(run)) return;
    if (latest.current.canUseMic && !latest.current.forceTyped) {
      await captureRef.current({ auto: true, run });
    }
  };

  /** After a failure: say the hint, then listen again unless we should switch to typing. */
  const retryOrType = async (run, hint) => {
    await say(hint);
    if (stale(run)) return;
    if (failRef.current >= MAX_FAILS) return; // reducer has switched this question to typing
    await captureRef.current({ auto: true, run });
  };

  /** Listen for yes / no by voice after reading the answer back. Numbers are never auto-confirmed. */
  const confirmByVoice = async (run) => {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await sleep(250);
      if (stale(run)) return;
      const r = await listen(lang.speechCode, {
        mode: 'short',
        noSpeechMs: 7000,
        endSilenceMs: 900,
        maxMs: 9000,
        onInterim: (txt) => {
          if (!stale(run)) setInterimText(txt);
        },
        onListeningChange: (on) => {
          if (!on || !stale(run)) setListening(on);
        },
      });
      if (stale(run)) return;
      setInterimText('');
      if (r.error && r.error !== 'no-speech') return; // leave the Yes / No buttons
      const heard = [r.transcript, ...(r.alternatives || [])].filter(Boolean);
      const answer = heard.map((t) => parseYesNo(t, lang)).find(Boolean);
      if (answer === 'yes') {
        dispatch({ type: 'CONFIRM' });
        return;
      }
      if (answer === 'no') {
        dispatch({ type: 'REJECT' });
        await askAgain();
        return;
      }
      if (attempt === 0) {
        await say(lang.confirm);
        if (stale(run)) return;
      }
    }
    // Still not understood: the big Yes / No buttons stay on screen.
  };

  const handleResult = async (result, { auto, run }) => {
    if (result.error) {
      const code = result.error;
      if (code === 'not-allowed' && auto && !tapTriedRef.current) {
        // The browser may refuse an automatic start. Do not call this "blocked":
        // show the pulsing button and continue from the farmer's tap.
        setNeedsTap(true);
        return;
      }
      if (FATAL_ERRORS.includes(code)) {
        setErrorBanner(lang.ui.errors[code]);
        dispatch({ type: 'ENABLE_TYPED_MODE', key: qKey });
        return;
      }
      if (code === 'no-speech') {
        noSpeechRef.current += 1;
        setStatusMessage(lang.ui.errors['no-speech']);
        if (noSpeechRef.current >= 2) {
          // Stop looping by ourselves; wait for a tap instead of forcing typing.
          noSpeechRef.current = 0;
          setNeedsTap(true);
          await say(lang.retry);
          return;
        }
        await say(lang.retry);
        if (stale(run)) return;
        await captureRef.current({ auto: true, run });
        return;
      }
      setStatusMessage(lang.ui.errors.aborted);
      setNeedsTap(true);
      return;
    }

    noSpeechRef.current = 0;

    const candidates = Array.from(
      new Set([result.transcript, ...(result.alternatives || [])].filter(Boolean))
    );
    if (candidates.length === 0) {
      setStatusMessage(lang.ui.lowConfidenceNote);
      failRef.current += 1;
      dispatch({ type: 'FAIL_ATTEMPT', key: qKey });
      await retryOrType(run, lang.retry);
      return;
    }

    let matchedCandidate = candidates[0];
    let parsed = { ok: false };
    for (const cand of candidates) {
      const attempt = parseAnswerForQuestion(cand);
      if (attempt.ok) {
        parsed = attempt;
        matchedCandidate = cand;
        break;
      }
      if (!parsed.invalidMessage && attempt.invalidMessage) {
        parsed = attempt;
      }
    }

    if (!parsed.ok) {
      // A number said in parts: keep the digits heard and ask only for the rest.
      const target = DIGIT_TARGET[qKey];
      if (target && partialRef.current < MAX_PARTIAL_ROUNDS) {
        const heardDigits = liveDigitsFor(qKey, candidates[0], lang);
        if (heardDigits.length > 0 && heardDigits.length < target) {
          partialRef.current += 1;
          carryRef.current = candidates[0];
          setInterimText(candidates[0]);
          const prompt = (lang.ui.partialHeard || '').replace('{digits}', spokenDigits(heardDigits));
          setStatusMessage(`${lang.ui.heardPrefix || 'Heard:'} ${heardDigits}`);
          await say(prompt);
          if (stale(run)) return;
          await captureRef.current({ auto: true, run });
          return;
        }
      }
      carryRef.current = '';
      partialRef.current = 0;
      const hint = parsed.invalidMessage || lang.retry;
      const heardPrefix = lang.ui.heardPrefix || 'Heard:';
      setStatusMessage(`${heardPrefix} "${candidates[0]}" — ${hint}`);
      failRef.current += 1;
      dispatch({ type: 'FAIL_ATTEMPT', key: qKey });
      await retryOrType(run, hint);
      return;
    }

    carryRef.current = '';
    partialRef.current = 0;
    failRef.current = 0;
    dispatch({
      type: 'ANSWER',
      raw: matchedCandidate,
      value: parsed.value,
      displayValue: parsed.displayValue,
      eventTime: parsed.eventTime,
      truncated: parsed.truncated,
    });
    await readBackForConfirmation(parsed);
    if (stale(run)) return;
    if (latest.current.canUseMic && !latest.current.forceTyped) {
      await confirmByVoice(run);
    }
  };

  const capture = async ({ auto = false, run: givenRun } = {}) => {
    const run = givenRun ?? ++runRef.current;
    if (!auto) {
      tapTriedRef.current = true;
      setNeedsTap(false);
    }
    stopSpeaking();
    setSpeaking(false);
    setErrorBanner('');
    setStatusMessage('');
    setInterimText(carryRef.current || '');
    // Let the speaker fully release the audio before the microphone opens (avoids hearing itself).
    await sleep(auto ? 300 : 150);
    if (stale(run)) return;

    const numeric = NUMERIC_KEYS.has(qKey);
    const result = await listen(lang.speechCode, {
      mode: numeric ? 'digits' : 'short',
      hint: HINT_BY_KEY[qKey] || '',
      carry: numeric ? carryRef.current : '',
      isComplete: completeCheckFor(qKey, lang),
      onInterim: (txt) => {
        if (!stale(run)) setInterimText(txt);
      },
      onListeningChange: (on) => {
        if (!on || !stale(run)) setListening(on);
      },
    });
    if (stale(run)) return;
    setInterimText('');
    await handleResult(result, { auto, run });
  };
  captureRef.current = capture;

  const handleMicTap = () => {
    if (listening) {
      stopListening(); // finish now with what was heard
      return;
    }
    capture({ auto: false });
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
    cancelTurn();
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
  const total = questionList(state).length;
  const current = state.questionIndex;
  const srProgress = lang.ui.questionProgress
    .replace('{current}', String(current + 1))
    .replace('{total}', String(total));
  const digitTarget = DIGIT_TARGET[qKey];

  return (
    <div className="flex flex-col gap-4">
      {showCountdown ? (
        <CountdownCard
          eventDate={state.answers.eventTime}
          lang={lang}
          onVoiceNotice={(msg) => setErrorBanner(msg)}
        />
      ) : null}

      {errorBanner ? (
        <p
          role="alert"
          aria-live="assertive"
          className="rounded-xl border-2 border-red-700 bg-red-50 px-4 py-3 text-xl font-semibold text-red-950"
        >
          {errorBanner}
        </p>
      ) : null}

      {!state.pending ? (
        <section key={current} className="step-card flex flex-col gap-4 rounded-2xl border-2 border-stone-300 bg-white p-5 shadow-sm">
          <ProgressDots current={current} total={total} srText={srProgress} />

          <div className="flex items-start justify-between gap-3">
            <h2 className="flex-1 text-2xl font-extrabold leading-snug text-stone-950">
              {lang.questions[qKey]}
            </h2>
            <button
              type="button"
              aria-label={lang.ui.listenAgain}
              onClick={() => {
                cancelTurn();
                askAgain();
              }}
              className="min-h-[56px] min-w-[56px] shrink-0 rounded-xl border-2 border-stone-400 bg-stone-50 p-3 text-2xl hover:bg-stone-100"
            >
              🔊
            </button>
          </div>

          {digitTarget && !forceTyped ? (
            <DigitBoxes
              count={digitTarget}
              digits={liveDigitsFor(qKey, interimText, lang)}
              active={listening}
            />
          ) : null}

          {listening && interimText && !digitTarget ? (
            <p
              aria-live="polite"
              className="rounded-xl bg-emerald-50 px-4 py-3 text-center text-xl italic text-emerald-950"
            >
              {interimText}
            </p>
          ) : null}

          {statusMessage ? (
            <p
              role="status"
              aria-live="polite"
              className="rounded-xl border-2 border-amber-700 bg-amber-50 px-4 py-3 text-xl font-semibold text-amber-950"
            >
              {statusMessage}
            </p>
          ) : null}

          {!forceTyped ? (
            <MicButton
              listening={listening}
              speaking={speaking}
              pulse={needsTap}
              disabled={!canUseMic}
              tapLabel={lang.ui.tapToSpeak}
              listeningLabel={lang.ui.listening}
              onClick={handleMicTap}
            />
          ) : (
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
                failRef.current = 0;
                capture({ auto: false });
              }}
            />
          )}

          {!forceTyped && CHOICE_KEYS.has(qKey) ? (
            <div className="space-y-2 border-t-2 border-stone-200 pt-4">
              <QuickPicks
                questionKey={qKey}
                lang={lang}
                onSubmit={(value) => {
                  setTypedError('');
                  handleTypedSubmit(value);
                }}
              />
            </div>
          ) : null}

          {!forceTyped && canUseMic && !listening ? (
            <button
              type="button"
              onClick={() => {
                cancelTurn();
                setShowTyped(true);
              }}
              className="min-h-[56px] w-full rounded-xl px-4 py-2 text-center text-xl font-semibold text-stone-700 underline underline-offset-4 hover:bg-stone-100 hover:text-stone-950"
            >
              {lang.ui.typeInstead}
            </button>
          ) : null}
        </section>
      ) : (
        <section className="flex flex-col gap-4 rounded-2xl border-2 border-emerald-800 bg-emerald-50 p-5 shadow-sm">
          <p className="text-center text-xl font-semibold text-stone-800">
            {lang.ui.understoodLabel}
          </p>
          <p className="break-words text-center text-4xl font-extrabold leading-tight text-emerald-950">
            {state.pending.displayValue}
          </p>
          {state.pending.truncated ? (
            <p className="text-center text-xl font-medium text-amber-950">
              {lang.ui.truncatedLast4Note}
            </p>
          ) : null}
          <p className="text-center text-xl font-medium text-stone-900">{lang.confirm}</p>

          <p
            aria-live="polite"
            aria-label={listening ? lang.ui.listening : ''}
            className="flex items-center justify-center gap-2 text-3xl"
          >
            {listening ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-red-100 px-4 py-1 text-red-800">
                <span className="inline-block h-3 w-3 animate-ping rounded-full bg-red-600" />
                🎙️
              </span>
            ) : speaking ? (
              <span aria-hidden="true">🔊</span>
            ) : null}
          </p>

          <div className="grid grid-cols-1 gap-3">
            <button
              type="button"
              onClick={() => {
                cancelTurn();
                dispatch({ type: 'CONFIRM' });
              }}
              className="min-h-[68px] w-full rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-3 text-2xl font-bold text-white transition-transform hover:bg-emerald-900 active:scale-95"
            >
              {lang.ui.confirmYes}
            </button>
            <button
              type="button"
              onClick={() => {
                cancelTurn();
                dispatch({ type: 'REJECT' });
                askAgain();
              }}
              className="min-h-[68px] w-full rounded-2xl border-2 border-red-900 bg-white px-5 py-3 text-2xl font-bold text-red-950 transition-transform hover:bg-red-50 active:scale-95"
            >
              {lang.ui.confirmNo}
            </button>
          </div>
        </section>
      )}

      {!state.pending ? (
        <div className="flex items-center justify-between gap-3 px-1 pb-2">
          <button
            type="button"
            onClick={() => {
              cancelTurn();
              dispatch({ type: 'BACK' });
            }}
            className="min-h-[56px] rounded-xl px-4 py-2 text-xl font-semibold text-stone-700 underline underline-offset-4 hover:bg-stone-100 hover:text-stone-950"
          >
            {lang.ui.back}
          </button>
          <button
            type="button"
            onClick={() => {
              cancelTurn();
              dispatch({ type: 'SKIP' });
            }}
            className="min-h-[56px] rounded-xl px-4 py-2 text-xl font-semibold text-stone-700 underline underline-offset-4 hover:bg-stone-100 hover:text-stone-950"
          >
            {lang.ui.iDontKnow}
          </button>
        </div>
      ) : null}
    </div>
  );
}
