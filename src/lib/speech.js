/**
 * Browser Web Speech API wrapper (recognition + synthesis).
 * No external network calls, no API keys, tap-to-talk only.
 */

let activeRecognition = null;
let manualStop = false;
let listeningNow = false;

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

function pickVoice(voices, speechCode) {
  if (!Array.isArray(voices) || voices.length === 0 || !speechCode) return null;
  const target = speechCode.toLowerCase();
  const primary = target.split('-')[0];
  const exact = voices.find((v) => (v.lang || '').toLowerCase() === target);
  if (exact) return exact;
  const samePrimary = voices.find((v) => (v.lang || '').toLowerCase().split('-')[0] === primary);
  return samePrimary || null;
}

/**
 * Wait up to 2 s for the "voiceschanged" event; prefer exact lang match,
 * then primary language match; return null if none.
 */
export function getVoiceFor(speechCode) {
  if (!isSynthesisSupported()) return Promise.resolve(null);
  const synth = window.speechSynthesis;
  const initial = synth.getVoices ? synth.getVoices() : [];
  if (initial && initial.length > 0) {
    return Promise.resolve(pickVoice(initial, speechCode));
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

    const onVoicesChanged = () => finish();
    if (synth.addEventListener) {
      synth.addEventListener('voiceschanged', onVoicesChanged);
    }
    const timer = setTimeout(finish, 2000);
  });
}

export function stopSpeaking() {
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
  // If browser reports loaded voices and none matches the target language, inform the UI.
  // If getVoices() stays empty (common on some Android WebViews), still attempt speaking via utterance.lang.
  const finalCount = synth.getVoices ? synth.getVoices().length : availableCount;
  if (!voice && finalCount > 0) {
    return { spoken: false, reason: 'no-voice' };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(safetyTimer);
      resolve(result);
    };

    const utterance = new SpeechSynthesisUtterance(content);
    utterance.lang = speechCode;
    if (voice) {
      utterance.voice = voice;
    }
    utterance.rate = 0.9;

    utterance.onend = () => finish({ spoken: true });
    utterance.onerror = (event) => {
      const err = event && event.error;
      if (err === 'canceled' || err === 'interrupted') {
        finish({ spoken: false, reason: 'canceled' });
      } else {
        finish({ spoken: false, reason: 'no-voice' });
      }
    };

    // Safety fallback if a browser fails to fire onend.
    const safetyTimer = setTimeout(() => finish({ spoken: true }), Math.max(10000, content.length * 160));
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
      activeRecognition.abort();
    } catch {
      // Ignore abort errors if recognition already stopped.
    }
  }
}

/**
 * Start tap-to-talk speech recognition.
 * Note: Chrome's Web Speech API may end a session early on a long pause;
 * this wrapper restarts up to 3 times before silenceMs, though the app
 * cannot fully control browser speech segmentation.
 */
export function listen(speechCode, options = {}) {
  const { silenceMs = 7000, maxMs = 20000, onInterim, onListeningChange } = options;

  if (!isRecognitionSupported()) {
    return Promise.resolve({ transcript: '', confidence: 0, error: 'unsupported' });
  }

  // Only one recognizer at a time; guard against a double start.
  if (activeRecognition || listeningNow) {
    return Promise.resolve({ transcript: '', confidence: 0, error: 'aborted' });
  }

  const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  manualStop = false;

  return new Promise((resolve) => {
    let settled = false;
    let restarts = 0;
    const maxRestarts = 3;
    const startedAt = Date.now();
    let lastInterim = '';
    let silenceTimer = null;
    let maxTimer = null;

    const setListening = (val) => {
      listeningNow = val;
      if (typeof onListeningChange === 'function') {
        onListeningChange(val);
      }
    };

    const cleanup = () => {
      clearTimeout(silenceTimer);
      clearTimeout(maxTimer);
      activeRecognition = null;
      setListening(false);
    };

    const settle = (result) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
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
        if (lastInterim.trim()) {
          settle({ transcript: lastInterim.trim(), confidence: 0, error: null });
        } else {
          settle({ transcript: '', confidence: 0, error: 'no-speech' });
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
      if (lastInterim.trim()) {
        settle({ transcript: lastInterim.trim(), confidence: 0, error: null });
      } else {
        settle({ transcript: '', confidence: 0, error: 'no-speech' });
      }
    }, maxMs);

    const startSession = () => {
      if (settled || manualStop) return;
      let rec;
      try {
        rec = new RecognitionCtor();
      } catch {
        settle({ transcript: '', confidence: 0, error: 'unsupported' });
        return;
      }

      activeRecognition = rec;
      rec.lang = speechCode;
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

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
          const alt = result && result[0];
          const text = (alt && alt.transcript) || '';
          if (result.isFinal) {
            const trimmed = text.trim();
            if (trimmed) {
              gotFinal = true;
              const conf = typeof alt.confidence === 'number' ? alt.confidence : 0;
              settle({ transcript: trimmed, confidence: conf, error: null });
              return;
            }
          } else {
            interimText += text;
          }
        }
        if (interimText.trim()) {
          lastInterim = interimText.trim();
          if (typeof onInterim === 'function') {
            onInterim(lastInterim);
          }
        }
      };

      rec.onerror = (event) => {
        const mapped = mapRecognitionError(event && event.error);
        sessionError = mapped;
        // Fatal errors end immediately without restarting.
        if (
          mapped === 'not-allowed' ||
          mapped === 'audio-capture' ||
          mapped === 'network' ||
          mapped === 'language-not-supported' ||
          mapped === 'unsupported'
        ) {
          settle({ transcript: '', confidence: 0, error: mapped });
        }
      };

      rec.onend = () => {
        setListening(false);
        activeRecognition = null;
        if (settled || gotFinal) return;

        if (manualStop) {
          if (lastInterim.trim()) {
            settle({ transcript: lastInterim.trim(), confidence: 0, error: null });
          } else {
            settle({ transcript: '', confidence: 0, error: sessionError || 'aborted' });
          }
          return;
        }

        const elapsed = Date.now() - startedAt;
        if (elapsed < silenceMs && restarts < maxRestarts && sessionError !== 'not-allowed') {
          restarts += 1;
          startSession();
          return;
        }

        if (lastInterim.trim()) {
          settle({ transcript: lastInterim.trim(), confidence: 0, error: null });
        } else {
          settle({ transcript: '', confidence: 0, error: sessionError || 'no-speech' });
        }
      };

      try {
        rec.start();
      } catch {
        settle({ transcript: '', confidence: 0, error: 'aborted' });
      }
    };

    startSession();
  });
}
