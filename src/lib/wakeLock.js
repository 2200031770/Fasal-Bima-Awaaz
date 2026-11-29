/**
 * Keep the screen awake while the farmer is answering questions.
 * On Android phones, a dimming screen can suspend the browser tab and stop the microphone.
 */
let sentinel = null;

export async function keepScreenAwake() {
  if (typeof navigator === 'undefined' || !navigator.wakeLock?.request) return false;
  if (sentinel) return true;
  try {
    sentinel = await navigator.wakeLock.request('screen');
    sentinel.addEventListener?.('release', () => {
      sentinel = null;
    });
    return true;
  } catch {
    return false;
  }
}

export async function releaseScreen() {
  const s = sentinel;
  sentinel = null;
  if (s) {
    try {
      await s.release();
    } catch {
      // ignore
    }
  }
}
