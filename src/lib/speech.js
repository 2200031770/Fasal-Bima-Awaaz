/**
 * Voice layer. Two engines behind one small API:
 *   1. Cloud engine (Sarvam AI, through our own server, see cloudVoice.js). Used only when
 *      the server says it has a key and the calls keep working.
 *   2. Browser Web Speech API (recognition + synthesis). Needs no key. This is the
 *      automatic fallback, so the app still works with no key and no server voice.
 * Components call only listen / speak / stopListening / stopSpeaking from this file.
 *
 * Notes on the browser engine (why browserListen() is built the way it is):
 *
 * - Chrome ends a recognition session by itself after a pause, and on Android it can end
 *   after only 1 to 2 seconds without speech. With continuous=false the old code returned
 *   after the FIRST pause, so a phone number said as "98765 ... 43210" came back cut off.
 * - listen() therefore runs continuous=true, restarts the browser session when it ends,
 *   keeps everything heard so far, and decides itself when the farmer has finished
 *   (silence timer, or "number is complete" for phone numbers).
 * - Android Chrome can report an interim result as isFinal with confidence 0. Those are
 *   treated as interim so they are neither dropped nor counted twice.
 * - Every browser event is written to a small trace buffer (see getSpeechTrace) so a
 *   failing phone can be debugged from the Voice check screen.
 */

import {
  cloudListen,
  cloudSpeak,
  cloudStopListening,
  cloudStopSpeaking,
  isCloudListening,
  isCloudSttReady,
  isCloudTtsReady,
} from './cloudVoice.js';

import { hasPackAudio, speakDigitsFromPack, speakFromPack, stopPack } from './audioPack.js';

let activeRecognition = null;
let manualStop = false;
let listeningNow = false;
let finishRequest = null;

const TRACE_MAX = 400;
const speechTrace = [];
let traceT0 = 0;

function trace(ev, detail = '') {
  const now = Date.now();
  if (!traceT0) traceT0 = now;
  speechTrace.push({ ms: now - traceT0, ev, detail: String(detail ?? '') });
  if (speechTrace.length > TRACE_MAX) speechTrace.shift();
}

/** Plain-text lines describing recent recognition events (for the Voice check screen). */
export function getSpeechTrace() {
  return speechTrace.map(
    (e) => `${String(e.ms).padStart(6, ' ')} ms  ${e.ev}${e.detail ? `  ${e.detail}` : ''}`
  );
}

export function clearSpeechTrace() {
  speechTrace.length = 0;
  traceT0 = 0;
}

function isBrowserRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/** True when ANY engine can listen (cloud recording works in more browsers than Web Speech). */
export function isRecognitionSupported() {
  return isCloudSttReady() || isBrowserRecognitionSupported();
}

/** Which engines are active right now (for the Voice check screen). */
export function getVoiceEngines() {
  return {
    listen: isCloudSttReady() ? 'cloud' : isBrowserRecognitionSupported() ? 'browser' : 'none',
    speak: isCloudTtsReady() ? 'cloud' : isBrowserSynthesisSupported() ? 'browser' : 'none',
  };
}

function isBrowserSynthesisSupported() {
  if (typeof window === 'undefined') return false;
  return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function isSynthesisSupported() {
  return isCloudTtsReady() || isBrowserSynthesisSupported();
}

export function isSecureContext() {
  if (typeof window === 'undefined') return false;
  if (window.isSecureContext === true) return true;
  if (typeof location !== 'undefined') {
    const host = location.hostname;
    if (location.protocol === 'https:' || host === 'localhost' || host === '127.0.0.1') {
      return true;
    }
  }
  return false;
}

export function isListening() {
  return listeningNow || isCloudListening();
}

export function isLowConfidence(confidence) {
  // Confidence 0 means unknown (not low); 0 < confidence < 0.5 is low.
  return typeof confidence === 'number' && confidence > 0 && confidence < 0.5;
}

function isGoogleVoice(voice) {
  return Boolean(voice && typeof voice.name === 'string' && voice.name.toLowerCase().includes('google'));
}

/**
 * Pick the best matching Web Speech synthesis voice for speechCode,
 * strongly preferring Chrome's Google voices when available.
 */
export function pickVoice(voices, speechCode) {
  if (!Array.isArray(voices) || voices.length === 0 || !speechCode) return null;
  const target = speechCode.toLowerCase();
  const primary = target.split('-')[0];

  const exactMatches = voices.filter((v) => (v.lang || '').toLowerCase() === target);
  const exactGoogle = exactMatches.find(isGoogleVoice);
  if (exactGoogle) return exactGoogle;
  if (exactMatches.length > 0) return exactMatches[0];

  const primaryMatches = voices.filter(
    (v) => (v.lang || '').toLowerCase().split('-')[0] === primary
  );
  const primaryGoogle = primaryMatches.find(isGoogleVoice);
  if (primaryGoogle) return primaryGoogle;
  if (primaryMatches.length > 0) return primaryMatches[0];

  return null;
}

/**
 * Wait up to 2 s for the "voiceschanged" event; prefer Google voices first,
 * exact lang match, then primary language match; return null if none.
 */
export function getVoiceFor(speechCode) {
  if (!isBrowserSynthesisSupported()) return Promise.resolve(null);
  const synth = window.speechSynthesis;
  const initial = synth.getVoices ? synth.getVoices() : [];
  if (initial && initial.length > 0) {
    const picked = pickVoice(initial, speechCode);
    if (picked) return Promise.resolve(picked);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (synth.removeEventListener) {
        synth.removeEventListener('voiceschanged', onVoicesChanged);
      }
      const voices = synth.getVoices ? synth.getVoices() : [];
      resolve(pickVoice(voices, speechCode));
    };

    const onVoicesChanged = () => {
      const voices = synth.getVoices ? synth.getVoices() : [];
      if (voices.length > 0) finish();
    };
    if (synth.addEventListener) {
      synth.addEventListener('voiceschanged', onVoicesChanged);
    }
    const timer = setTimeout(finish, 1800);
  });
}

function browserStopSpeaking() {
  if (!isBrowserSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore synthesis cancel errors on unsupported devices.
  }
}

export function stopSpeaking() {
  stopPack();
  cloudStopSpeaking();
  browserStopSpeaking();
}

/** True when a recorded clip exists for this exact sentence (so speaking cannot fail). */
export function canSpeakFromPack(text, speechCode) {
  return hasPackAudio(String(text || '').trim(), speechCode);
}

/**
 * Read a number digit by digit: recorded digits first, then the normal voices.
 * `fallbackText` is what the normal voices should say if recorded digits are missing.
 */
export async function speakDigits(digitString, speechCode, fallbackText) {
  const packed = await speakDigitsFromPack(digitString, speechCode);
  if (packed.spoken || packed.reason === 'canceled') return packed;
  return speak(fallbackText ?? digitString, speechCode);
}

/**
 * Speak text. Order: recorded clip (always works) -> cloud voice (if ready) -> browser voice.
 */
export async function speak(text, speechCode) {
  const content = String(text || '').trim();
  if (content && hasPackAudio(content, speechCode)) {
    const fromPack = await speakFromPack(content, speechCode);
    if (fromPack.spoken || fromPack.reason === 'canceled') return fromPack;
    trace('pack-fallback', fromPack.reason);
  }
  if (content && isCloudTtsReady()) {
    const res = await cloudSpeak(content, speechCode);
    if (res.spoken || res.reason === 'canceled') return res;
    trace('cloud-speak-fallback', res.reason);
  }
  return browserSpeak(text, speechCode);
}

async function browserSpeak(text, speechCode) {
  if (!isBrowserSynthesisSupported()) {
    return { spoken: false, reason: 'unsupported' };
  }
  const content = String(text || '').trim();
  if (!content) {
    return { spoken: false, reason: 'empty' };
  }

  browserStopSpeaking();
  const synth = window.speechSynthesis;
  const availableCount = synth.getVoices ? synth.getVoices().length : 0;
  const voice = await getVoiceFor(speechCode);
  const finalCount = synth.getVoices ? synth.getVoices().length : availableCount;
  if (!voice && finalCount > 0) {
    return { spoken: false, reason: 'no-voice' };
  }

  return new Promise((resolve) => {
    let settled = false;
    let pollTimer = null;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(safetyTimer);
      clearInterval(pollTimer);
      resolve(result);
    };

    const utterance = new SpeechSynthesisUtterance(content);
    utterance.lang = (voice && voice.lang) || speechCode;
    if (voice) {
      utterance.voice = voice;
    }
    utterance.rate = 0.92;

    utterance.onend = () => finish({ spoken: true, voiceName: voice ? voice.name : '' });
    utterance.onerror = (event) => {
      const err = event && event.error;
      if (err === 'canceled' || err === 'interrupted') {
        finish({ spoken: false, reason: 'canceled' });
      } else {
        finish({ spoken: false, reason: 'no-voice' });
      }
    };

    const safetyTimer = setTimeout(
      () => finish({ spoken: true, voiceName: voice ? voice.name : '' }),
      Math.max(10000, content.length * 160)
    );
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      finish({ spoken: false, reason: 'unsupported' });
    }

    // Some Android builds never fire utterance.onend. Poll the speaking flag so listening
    // can start as soon as the voice has really stopped (not after the long safety timer).
    const spokenAt = Date.now();
    pollTimer = setInterval(() => {
      if (settled) return;
      if (Date.now() - spokenAt > 800 && !synth.speaking && !synth.pending) {
        finish({ spoken: true, voiceName: voice ? voice.name : '' });
      }
    }, 250);
  });
}

/**
 * Separate digits with commas and spaces so speech synthesis reads them one by one.
 */
export function spokenDigits(str) {
  const cleaned = String(str ?? '').trim().replace(/\s+/g, '');
  if (!cleaned) return '';
  return cleaned.split('').join(', ');
}

const KNOWN_ERRORS = new Set([
  'not-allowed',
  'unsupported',
  'no-speech',
  'network',
  'audio-capture',
  'language-not-supported',
  'aborted',
]);

function mapRecognitionError(code) {
  if (code === 'service-not-allowed') return 'not-allowed';
  if (KNOWN_ERRORS.has(code)) return code;
  return 'aborted';
}

/**
 * Finish the current listen() call now, returning whatever has been heard so far
 * (it does not throw the audio away).
 */
export function stopListening() {
  if (cloudStopListening()) return;
  browserStopListening();
}

function browserStopListening() {
  manualStop = true;
  if (finishRequest) {
    finishRequest('manual');
    return;
  }
  if (activeRecognition) {
    try {
      activeRecognition.stop();
    } catch {
      try {
        activeRecognition.abort();
      } catch {
        // Ignore stop/abort errors if recognition already stopped.
      }
    }
  }
}

function collectAlternatives(result) {
  const alts = [];
  if (!result) return alts;
  const len = typeof result.length === 'number' ? result.length : 1;
  for (let j = 0; j < len; j += 1) {
    const t = String(result[j]?.transcript || '').trim();
    if (t && !alts.includes(t)) {
      alts.push(t);
    }
  }
  return alts;
}

function joinText(a, b) {
  return [a, b]
    .map((x) => String(x ?? '').trim())
    .filter(Boolean)
    .join(' ');
}

/** Turn a SpeechRecognitionEvent into plain items (exported for tests). */
export function readRecognitionResults(event) {
  const items = [];
  const results = (event && event.results) || [];
  for (let i = 0; i < results.length; i += 1) {
    const r = results[i];
    const alts = collectAlternatives(r);
    const conf = typeof r?.[0]?.confidence === 'number' ? r[0].confidence : 0;
    items.push({ text: alts[0] || '', alts, isFinal: Boolean(r?.isFinal), confidence: conf });
  }
  return items;
}

/**
 * Combine the results of ONE recognition session into a single text.
 * - Final results are all kept, in order (pauses inside a number create several finals).
 * - Chrome reports interim results with confidence 0. Android may also flag an interim
 *   copy as isFinal with confidence 0. When the engine reports confidence at all, a final
 *   with confidence 0 is therefore treated as interim, and only the newest unfinished
 *   piece after the last real final is appended.
 */
export function summarizeSession(items) {
  const list = Array.isArray(items) ? items.filter(Boolean) : [];
  const reportsConfidence = list.some((r) => r.confidence > 0);
  const isGoodFinal = (r) => r.isFinal && r.text && (!reportsConfidence || r.confidence > 0);

  let lastGood = -1;
  list.forEach((r, i) => {
    if (isGoodFinal(r)) lastGood = i;
  });
  const finals = list.filter(isGoodFinal);
  const tail = list.slice(lastGood + 1).filter((r) => r.text);
  const weak = tail.length ? tail[tail.length - 1] : null;

  const finalText = finals.map((r) => r.text.trim()).join(' ').trim();
  let text = finalText;
  if (weak) {
    const w = weak.text.trim();
    const lastFinal = finals.length ? finals[finals.length - 1].text.trim() : '';
    if (w && w !== lastFinal) text = joinText(finalText, w);
  }

  const confs = finals.map((r) => r.confidence).filter((c) => c > 0);
  const confidence = confs.length ? confs.reduce((a, b) => a + b, 0) / confs.length : 0;
  let alternatives = [];
  if (finals.length === 1 && !weak) alternatives = finals[0].alts;
  else if (list.length === 1) alternatives = list[0].alts;
  return { text, confidence, finalCount: finals.length, alternatives };
}

const FATAL_ERRORS = new Set([
  'not-allowed',
  'audio-capture',
  'network',
  'language-not-supported',
  'unsupported',
]);

/**
 * Listen for one answer.
 *
 * options:
 *   mode            'short' (default) or 'digits' (longer waits, tolerates pauses between digits)
 *   carry           text already heard for this question (used to continue a partial number)
 *   isComplete(txt) return true when the heard text is already a complete answer
 *                   (phone number with 10 digits): finishes after a short grace period
 *   onInterim(txt)  called with everything heard so far (carry + this call), live
 *   onListeningChange(bool)
 *   noSpeechMs      give up if nothing is heard at all (default 10 s, digits 12 s)
 *   endSilenceMs    finish after this much silence once something was heard
 *                   (default 1.5 s, digits 2.6 s)
 *   completeGraceMs wait this long after isComplete() is true (default 0.9 s)
 *   maxMs           hard limit (default 15 s, digits 30 s)
 *
 * Resolves with { transcript, alternatives, confidence, error, reason, interrupted }.
 * error is null when something usable was heard, even if the browser stopped early.
 */
export async function listen(speechCode, options = {}) {
  if (isCloudSttReady()) {
    trace('listen', `cloud lang=${speechCode}`);
    const r = await cloudListen(speechCode, options);
    // The cloud call failed after the farmer spoke (bad key, busy, no signal). Do not lose the turn:
    // listen again with the phone's own engine. After 2 failures the cloud pauses by itself.
    if (r && r.reason === 'cloud-failed') {
      trace('listen', `cloud failed (${r.sttError || 'unknown'}), retrying on browser engine`);
      const b = await browserListen(speechCode, options);
      // Say plainly that this answer did NOT come from Sarvam, and why.
      return { ...b, meta: { engine: 'browser', fallbackUsed: true, cloudError: r.sttError || 'unknown', languageCode: speechCode } };
    }
    return r;
  }
  const b = await browserListen(speechCode, options);
  return { ...b, meta: { engine: 'browser', fallbackUsed: false, languageCode: speechCode } };
}

function browserListen(speechCode, options = {}) {
  const { mode = 'short', carry = '', isComplete = null, onInterim, onListeningChange } = options;
  const digits = mode === 'digits';
  const noSpeechMs = options.noSpeechMs ?? options.silenceMs ?? (digits ? 12000 : 10000);
  const endSilenceMs = options.endSilenceMs ?? (digits ? 2600 : 1500);
  const completeGraceMs = options.completeGraceMs ?? 900;
  const maxMs = options.maxMs ?? (digits ? 30000 : 15000);
  const maxRestarts = options.maxRestarts ?? 12;
  const finishWaitMs = options.finishWaitMs ?? 900;
  const restartDelayMs = options.restartDelayMs ?? 200;

  if (!isBrowserRecognitionSupported()) {
    return Promise.resolve({ transcript: '', alternatives: [], confidence: 0, error: 'unsupported' });
  }
  if (activeRecognition || listeningNow) {
    return Promise.resolve({ transcript: '', alternatives: [], confidence: 0, error: 'aborted' });
  }

  const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  manualStop = false;
  const initialCarry = String(carry || '').trim();
  trace('listen', `lang=${speechCode} mode=${mode} carry="${initialCarry}"`);

  return new Promise((resolve) => {
    let settled = false;
    let finishing = false;
    let finishReason = '';
    let carryText = initialCarry;
    let sessionText = '';
    let sessionSummary = { confidence: 0, alternatives: [], finalCount: 0, text: '' };
    let heardNew = false;
    let restarts = 0;
    let quickEnds = 0;
    let fatalError = null;
    let lastShown = initialCarry;
    const startedAt = Date.now();
    let activityTimer = null;
    let noSpeechTimer = null;
    let maxTimer = null;
    let finishTimer = null;
    let restartTimer = null;

    const fullText = () => joinText(carryText, sessionText);

    const setListening = (val) => {
      listeningNow = val;
      if (typeof onListeningChange === 'function') onListeningChange(val);
    };

    const clearTimers = () => {
      clearTimeout(activityTimer);
      clearTimeout(noSpeechTimer);
      clearTimeout(maxTimer);
      clearTimeout(finishTimer);
      clearTimeout(restartTimer);
    };

    const settle = (reason, errorCode = null) => {
      if (settled) return;
      settled = true;
      clearTimers();
      finishRequest = null;
      const rec = activeRecognition;
      activeRecognition = null;
      if (rec && errorCode) {
        try {
          rec.abort();
        } catch {
          // Ignore abort errors.
        }
      }
      setListening(false);
      const transcript = fullText();
      let error = errorCode;
      if (!error && !heardNew) error = 'no-speech';
      // Keep partial text instead of failing: the answer checker decides if it is enough.
      if (error && error !== 'no-speech' && transcript) error = null;
      const altsValid = !initialCarry && restarts === 0;
      const alternatives = Array.from(
        new Set([transcript, ...(altsValid ? sessionSummary.alternatives || [] : [])].filter(Boolean))
      );
      trace('settle', `${reason} text="${transcript}" error=${error || ''}`);
      resolve({
        transcript,
        alternatives,
        confidence: altsValid ? sessionSummary.confidence || 0 : 0,
        error,
        reason,
        interrupted: transcript && fatalError ? fatalError : null,
      });
    };

    const requestFinish = (reason) => {
      if (settled || finishing) return;
      finishing = true;
      finishReason = reason;
      trace('finish', reason);
      clearTimeout(activityTimer);
      clearTimeout(noSpeechTimer);
      clearTimeout(maxTimer);
      clearTimeout(restartTimer);
      const rec = activeRecognition;
      if (!rec) {
        settle(reason);
        return;
      }
      finishTimer = setTimeout(() => settle(reason), finishWaitMs);
      try {
        rec.stop();
      } catch {
        try {
          rec.abort();
        } catch {
          // Ignore stop/abort errors.
        }
      }
    };
    finishRequest = requestFinish;

    const armActivityTimer = () => {
      clearTimeout(activityTimer);
      if (finishing || settled) return;
      const text = fullText();
      if (!text) return;
      let complete = false;
      try {
        complete = typeof isComplete === 'function' && Boolean(isComplete(text));
      } catch {
        complete = false;
      }
      activityTimer = setTimeout(
        () => requestFinish(complete ? 'complete' : 'silence'),
        complete ? completeGraceMs : endSilenceMs
      );
    };

    const startSession = () => {
      if (settled || finishing) return;
      let rec;
      try {
        rec = new RecognitionCtor();
      } catch {
        settle('error', 'unsupported');
        return;
      }
      activeRecognition = rec;
      rec.lang = speechCode;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = digits ? 3 : 5;
      const sessionStart = Date.now();
      let gotResult = false;
      sessionText = '';

      rec.onstart = () => {
        trace('onstart', `session ${restarts + 1}`);
        setListening(true);
      };

      rec.onresult = (event) => {
        if (settled) return;
        gotResult = true;
        const summary = summarizeSession(readRecognitionResults(event));
        sessionText = summary.text;
        sessionSummary = summary;
        if (summary.text) heardNew = true;
        trace('result', `finals=${summary.finalCount} text="${summary.text}"`);
        const shown = fullText();
        if (shown !== lastShown) {
          lastShown = shown;
          if (typeof onInterim === 'function') onInterim(shown);
        }
        armActivityTimer();
      };

      rec.onerror = (event) => {
        const raw = event && event.error;
        const mapped = mapRecognitionError(raw);
        trace('onerror', raw);
        // no-speech and aborted are normal browser events; onend follows and we restart.
        if (raw === 'no-speech' || raw === 'aborted') return;
        if (FATAL_ERRORS.has(mapped)) {
          fatalError = mapped;
          settle('error', mapped);
        }
      };

      rec.onend = () => {
        trace('onend', `ran ${Date.now() - sessionStart} ms, results=${gotResult}`);
        if (activeRecognition === rec) activeRecognition = null;
        if (settled) return;
        carryText = joinText(carryText, sessionText);
        sessionText = '';
        if (finishing) {
          clearTimeout(finishTimer);
          settle(finishReason);
          return;
        }
        if (!gotResult && Date.now() - sessionStart < 500) quickEnds += 1;
        else quickEnds = 0;
        if (quickEnds >= 3) {
          settle('error', 'aborted');
          return;
        }
        if (restarts >= maxRestarts || Date.now() - startedAt >= maxMs) {
          requestFinish('max');
          return;
        }
        restarts += 1;
        trace('restart', `#${restarts}`);
        restartTimer = setTimeout(startSession, restartDelayMs);
      };

      try {
        rec.start();
      } catch (err) {
        trace('start-error', err && err.message);
        settle('error', 'aborted');
      }
    };

    noSpeechTimer = setTimeout(() => {
      if (!heardNew) requestFinish('no-speech');
    }, noSpeechMs);
    maxTimer = setTimeout(() => requestFinish('max'), maxMs);
    if (initialCarry && typeof onInterim === 'function') onInterim(initialCarry);
    startSession();
  });
}
