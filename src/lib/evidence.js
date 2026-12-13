/**
 * "Proof pack": a time-stamped message a farmer can send to the bank, the agriculture office or a
 * family member, with the report details, a map link and the number of photos taken.
 * Pure functions plus thin wrappers around the browser (geolocation, share), all injectable for tests.
 * Nothing here uploads anything. Sending happens only through the phone's own share sheet or WhatsApp.
 */
import { getCountdown } from './countdown.js';

export const MAX_PHOTOS = 4;

export const mapsLink = (lat, lng) => `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;

export const whatsappLink = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;

const fill = (tpl, vars) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));

export function formatStamp(date) {
  const d = date instanceof Date ? date : new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Build the English message. English is used on purpose: bank and agriculture staff read it,
 * while the farmer sees everything else on screen in his own language.
 * `rows` is the list of { label, value } already shown in the summary (English labels).
 */
export function buildProofText({ rows, farmerName, stateName, location, photoCount, eventTime, now = new Date(), s }) {
  const lines = [s.messageHeader, ''];
  if (farmerName) lines.push(`Name: ${farmerName}`);
  if (stateName) lines.push(`State: ${stateName}`);
  for (const r of rows) lines.push(`${r.label}: ${r.value || 'not provided'}`);
  lines.push('');
  if (location && typeof location.lat === 'number') {
    const acc = Number.isFinite(location.accuracy) ? ` (about ${Math.round(location.accuracy)} m)` : '';
    lines.push(`${s.location}: ${mapsLink(location.lat, location.lng)}${acc}`);
  }
  if (photoCount > 0) lines.push(fill(s.photos, { n: photoCount }));
  lines.push(`${s.preparedAt}: ${formatStamp(now)}`);
  if (eventTime) {
    const c = getCountdown(eventTime, now);
    lines.push(
      c.status === 'expired' ? s.windowOver : fill(s.windowLeft, { h: c.hours, m: c.minutes })
    );
  }
  return lines.join('\n');
}

/** Ask the phone where it is. Always resolves; never throws. */
export function getLocation({ timeoutMs = 12000, geo = typeof navigator !== 'undefined' ? navigator.geolocation : null } = {}) {
  if (!geo || typeof geo.getCurrentPosition !== 'function') return Promise.resolve({ error: 'unsupported' });
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(v);
    };
    const timer = setTimeout(() => finish({ error: 'timeout' }), timeoutMs + 1500);
    try {
      geo.getCurrentPosition(
        (pos) =>
          finish({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            at: pos.timestamp || Date.now(),
          }),
        (err) => finish({ error: err && err.code === 1 ? 'denied' : err && err.code === 3 ? 'timeout' : 'unavailable' }),
        { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 30000 }
      );
    } catch {
      finish({ error: 'unavailable' });
    }
  });
}

/**
 * Open the phone's share sheet with the text (and photos when the phone allows files).
 * Returns 'shared' | 'cancelled' | 'unsupported'.
 */
export async function shareProof({ text, files = [], nav = typeof navigator !== 'undefined' ? navigator : null }) {
  if (!nav || typeof nav.share !== 'function') return 'unsupported';
  try {
    const withFiles = files.length > 0 && typeof nav.canShare === 'function' && nav.canShare({ files });
    await nav.share(withFiles ? { text, files } : { text });
    return 'shared';
  } catch (err) {
    return err && err.name === 'AbortError' ? 'cancelled' : 'unsupported';
  }
}

export async function copyText(text, nav = typeof navigator !== 'undefined' ? navigator : null) {
  try {
    if (nav && nav.clipboard && nav.clipboard.writeText) {
      await nav.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through
  }
  return false;
}
