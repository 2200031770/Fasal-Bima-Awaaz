/**
 * Keep the phone screen on while the farmer is answering questions.
 * A dimming or locking screen can stop the microphone, which looks like
 * "the mic deactivated by itself". Uses the Screen Wake Lock API where it exists
 * (Chrome on Android); silently does nothing elsewhere.
 */

let sentinel = null;
let wanted = false;
let listenerAdded = false;

async function acquire() {
  if (!wanted) return;
  try {
    if (typeof navigator !== 'undefined' && 'wakeLock' in navigator && !sentinel) {
      sentinel = await navigator.wakeLock.request('screen');
      sentinel.addEventListener('release', () => {
        sentinel = null;
      });
    }
  } catch {
    sentinel = null; // Not allowed (battery saver, background tab): ignore.
  }
}

function onVisibility() {
  if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
    acquire();
  }
}

export function keepScreenAwake() {
  wanted = true;
  if (typeof document !== 'undefined' && !listenerAdded) {
    document.addEventListener('visibilitychange', onVisibility);
    listenerAdded = true;
  }
  acquire();
}

export function releaseScreen() {
  wanted = false;
  if (typeof document !== 'undefined' && listenerAdded) {
    document.removeEventListener('visibilitychange', onVisibility);
    listenerAdded = false;
  }
  if (sentinel) {
    try {
      sentinel.release();
    } catch {
      // Ignore release errors.
    }
    sentinel = null;
  }
}
