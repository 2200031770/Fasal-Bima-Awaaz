/**
 * Browser Web Speech API wrapper (recognition + synthesis).
 * No external network calls, no API keys, tap-to-talk only.
 */

let activeRecognition = null;
let manualStop = false;
let listeningNow = false;
let speakingNow = false;

export function isSpeaking() {
  return speakingNow;
}

export function isRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isSynthesisSupported() {
  if (typeof window === 'undefined') return false;
  return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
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
  return listeningNow;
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
  if (!isSynthesisSupported()) return Promise.resolve(null);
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

export function stopSpeaking() {
  speakingNow = false;
  if (!isSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore synthesis cancel errors on unsupported devices.
  }
}

export async function speak(text, speechCode) {
  if (!isSynthesisSupported()) {
    return { spoken: false, reason: 'unsupported' };
  }
  const content = String(text || '').trim();
  if (!content) {
    return { spoken: false, reason: 'empty' };
  }

  stopSpeaking();
  const synth = window.speechSynthesis;
  const availableCount = synth.getVoices ? synth.getVoices().length : 0;
  const voice = await getVoiceFor(speechCode);
  const finalCount = synth.getVoices ? synth.getVoices().length : availableCount;
  if (!voice && finalCount > 0) {
    return { spoken: false, reason: 'no-voice' };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      speakingNow = false;
      clearTimeout(safetyTimer);
      resolve(result);
    };

    const utterance = new SpeechSynthesisUtterance(content);
    utterance.lang = (voice && voice.lang) || speechCode;
    if (voice) {
      utterance.voice = voice;
    }
    utterance.rate = 0.92;
    speakingNow = true;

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

export function stopListening() {
  manualStop = true;
  if (activeRecognition) {
    try {
      // Prefer .stop() so buffered speech is still finalized and returned.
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

/**
 * Start tap-to-talk speech recognition.
 * Uses up to 5 recognition alternatives and settles promptly if interim speech
 * was captured before the browser ended the session.
 */
/**
 * Probe synthesis voices for a list of configured languages.
 */
export async function probeDeviceVoices(languages) {
  const result = {};
  for (const item of languages || []) {
    const v = await getVoiceFor(item.speechCode);
    result[item.code] = {
      speechCode: item.speechCode,
      available: Boolean(v),
      voiceName: v ? v.name : null,
    };
  }
  return result;
}

/**
 * Try listen() across speechCodeAlternatives if language-not-supported is returned.
 */
export async function listenWithAlternatives(codes, options = {}) {
  const list = Array.isArray(codes) && codes.length > 0 ? codes : ['en-IN'];
  let lastResult = { transcript: '', alternatives: [], confidence: 0, error: 'unsupported' };
  for (const code of list) {
    lastResult = await listen(code, options);
    if (lastResult.error !== 'language-not-supported') {
      return lastResult;
    }
  }
  return lastResult;
}

export function listen(speechCode, options = {}) {
  const {
    continuous = false,
    silenceMs = continuous ? 2000 : 7000,
    maxMs = 20000,
    interimGraceMs = 1500,
    onInterim,
    onListeningChange,
  } = options;

  if (!isRecognitionSupported()) {
    return Promise.resolve({ transcript: '', alternatives: [], confidence: 0, error: 'unsupported' });
  }

  // Never listen while the app is speaking or another recognizer is active.
  if (speakingNow || activeRecognition || listeningNow) {
    return Promise.resolve({ transcript: '', alternatives: [], confidence: 0, error: 'aborted' });
  }

  const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  manualStop = false;

  return new Promise((resolve) => {
    let settled = false;
    let restarts = 0;
    const maxRestarts = continuous ? 0 : 3;
    const startedAt = Date.now();
    let lastInterim = '';
    const finalSegments = [];
    let bestConfidence = 0;
    let lastAlternatives = [];
    let silenceTimer = null;
    let maxTimer = null;
    let graceTimer = null;

    const setListening = (val) => {
      listeningNow = val;
      if (typeof onListeningChange === 'function') {
        onListeningChange(val);
      }
    };

    const cleanup = () => {
      clearTimeout(silenceTimer);
      clearTimeout(maxTimer);
      clearTimeout(graceTimer);
      activeRecognition = null;
      setListening(false);
    };

    const settle = (result) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const settleFromContinuous = () => {
      const joined = finalSegments.join(' ').trim();
      if (joined) {
        settle({
          transcript: joined,
          alternatives: lastAlternatives.length ? lastAlternatives : [joined],
          confidence: bestConfidence,
          error: null,
        });
      } else {
        settle({ transcript: '', alternatives: [], confidence: 0, error: 'no-speech' });
      }
    };

    const resetSilenceTimer = () => {
      clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => {
        manualStop = true;
        if (activeRecognition) {
          try {
            activeRecognition.stop();
          } catch {
            // Ignore stop error.
          }
        }
        if (continuous) {
          settleFromContinuous();
        } else {
          const trimmed = lastInterim.trim();
          if (trimmed) {
            settle({ transcript: trimmed, alternatives: [trimmed], confidence: 0, error: null });
          } else {
            settle({ transcript: '', alternatives: [], confidence: 0, error: 'no-speech' });
          }
        }
      }, silenceMs);
    };

    maxTimer = setTimeout(() => {
      manualStop = true;
      if (activeRecognition) {
        try {
          activeRecognition.stop();
        } catch {
          // Ignore stop error.
        }
      }
      if (continuous) {
        settleFromContinuous();
      } else {
        const trimmed = lastInterim.trim();
        if (trimmed) {
          settle({ transcript: trimmed, alternatives: [trimmed], confidence: 0, error: null });
        } else {
          settle({ transcript: '', alternatives: [], confidence: 0, error: 'no-speech' });
        }
      }
    }, maxMs);

    const startSession = () => {
      if (settled || manualStop) return;
      let rec;
      try {
        rec = new RecognitionCtor();
      } catch {
        settle({ transcript: '', alternatives: [], confidence: 0, error: 'unsupported' });
        return;
      }

      activeRecognition = rec;
      rec.lang = speechCode;
      rec.continuous = continuous;
      rec.interimResults = true;
      rec.maxAlternatives = 5;

      let gotFinal = false;
      let sessionError = null;

      rec.onstart = () => {
        setListening(true);
        resetSilenceTimer();
      };

      rec.onresult = (event) => {
        resetSilenceTimer();
        let interimText = '';
        for (let i = event.resultIndex || 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const alts = collectAlternatives(result);
          const primaryText = alts[0] || '';
          if (result.isFinal) {
            if (primaryText) {
              const conf = typeof result[0]?.confidence === 'number' ? result[0].confidence : 0;
              if (continuous) {
                finalSegments.push(primaryText);
                bestConfidence = Math.max(bestConfidence, conf);
                lastAlternatives = alts;
                if (typeof onInterim === 'function') {
                  onInterim(finalSegments.join(' '));
                }
              } else {
                gotFinal = true;
                settle({
                  transcript: primaryText,
                  alternatives: alts,
                  confidence: conf,
                  error: null,
                });
                return;
              }
            }
          } else if (primaryText) {
            interimText += `${primaryText} `;
          }
        }
        const cleanedInterim = interimText.trim();
        if (cleanedInterim) {
          lastInterim = cleanedInterim;
          if (typeof onInterim === 'function') {
            onInterim(continuous ? `${finalSegments.join(' ')} ${lastInterim}`.trim() : lastInterim);
          }
        }
      };

      rec.onerror = (event) => {
        const mapped = mapRecognitionError(event && event.error);
        sessionError = mapped;
        if (
          mapped === 'not-allowed' ||
          mapped === 'audio-capture' ||
          mapped === 'network' ||
          mapped === 'language-not-supported' ||
          mapped === 'unsupported'
        ) {
          settle({ transcript: '', alternatives: [], confidence: 0, error: mapped });
        }
      };

      rec.onend = () => {
        setListening(false);
        activeRecognition = null;
        if (settled || gotFinal) return;

        if (continuous) {
          settleFromContinuous();
          return;
        }

        // For non-numeric questions: use interim text only if no final arrives within interimGraceMs.
        if (lastInterim.trim()) {
          const trimmed = lastInterim.trim();
          graceTimer = setTimeout(() => {
            settle({ transcript: trimmed, alternatives: [trimmed], confidence: 0, error: null });
          }, interimGraceMs);
          return;
        }

        if (manualStop) {
          settle({
            transcript: '',
            alternatives: [],
            confidence: 0,
            error: sessionError || 'aborted',
          });
          return;
        }

        const elapsed = Date.now() - startedAt;
        if (elapsed < silenceMs && restarts < maxRestarts && sessionError !== 'not-allowed') {
          restarts += 1;
          startSession();
          return;
        }

        settle({
          transcript: '',
          alternatives: [],
          confidence: 0,
          error: sessionError || 'no-speech',
        });
      };

      try {
        rec.start();
      } catch {
        settle({ transcript: '', alternatives: [], confidence: 0, error: 'aborted' });
      }
    };

    startSession();
  });
}
