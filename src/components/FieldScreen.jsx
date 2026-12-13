import { useEffect, useState } from 'react';
import { flowStrings } from '../config/flowStrings.js';
import { proofStrings } from '../config/proofStrings.js';
import { MAX_PHOTOS, getLocation } from '../lib/evidence.js';
import { speak, stopSpeaking } from '../lib/speech.js';
import CameraCapture from './CameraCapture.jsx';

const fill = (tpl, vars) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));

/**
 * Step after the questions. "Are you near your damaged crop?" No camera, GPS or microphone permission is
 * asked until the farmer answers Yes and taps the matching button. GPS is a position of the PHONE: it is
 * never described as proof of the land or of the damage.
 */
export default function FieldScreen({ state, lang, dispatch }) {
  const t = flowStrings(lang.code);
  const p = proofStrings(lang.code);
  const { atField, location, photos } = state.field;
  const [camera, setCamera] = useState(false);
  const [gps, setGps] = useState('idle'); // idle | busy | ok | denied | failed | unsupported
  const guides = [t.photoGuide1, t.photoGuide2, t.photoGuide3];

  useEffect(() => {
    speak(t.fieldTitle, lang.speechCode).catch(() => {});
    return () => stopSpeaking();
  }, [lang.code]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch) => dispatch({ type: 'SET_FIELD', patch });

  const findLocation = async () => {
    setGps('busy');
    const r = await getLocation();
    if (r.error) {
      setGps(r.error === 'denied' ? 'denied' : r.error === 'unsupported' ? 'unsupported' : 'failed');
      return;
    }
    set({ location: r });
    setGps('ok');
  };

  const big = 'min-h-[64px] w-full rounded-2xl border-2 px-4 py-3 text-xl font-bold';
  const gpsMsg = { busy: p.locating, ok: fill(p.locationSaved, { m: Math.round(location?.accuracy || 0) }), denied: p.locationDenied, failed: p.locationFailed, unsupported: p.locationUnsupported }[gps];

  if (atField === null || atField === undefined) {
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-3xl font-extrabold leading-snug text-stone-950">{t.fieldTitle}</h2>
        <button type="button" onClick={() => set({ atField: true })} className={`${big} border-emerald-950 bg-emerald-800 text-white`}>{t.fieldYes}</button>
        <button type="button" onClick={() => { set({ atField: false }); dispatch({ type: 'FIELD_DONE' }); }} className={`${big} border-stone-700 bg-white text-stone-950`}>{t.fieldNo}</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-extrabold text-stone-950">{p.addLocation}</h2>
      <button type="button" onClick={findLocation} disabled={gps === 'busy'} className={`${big} border-stone-700 bg-white text-stone-950`}>
        {gps === 'ok' || gps === 'failed' ? `↺ ${t.retry}` : t.gpsFind}
      </button>
      {gpsMsg ? <p role="status" className="text-xl font-semibold text-stone-900">{gpsMsg}</p> : null}

      <h2 className="text-2xl font-extrabold text-stone-950">📷 {t.photosLabel} ({photos.length}/{MAX_PHOTOS})</h2>
      {photos.length < MAX_PHOTOS ? <p className="text-xl text-stone-800">{guides[Math.min(photos.length, guides.length - 1)]}</p> : null}
      {camera ? (
        <CameraCapture
          lang={lang}
          getGps={() => (location ? { lat: location.lat, lng: location.lng, accuracy: location.accuracy } : null)}
          onPhoto={(ph) => set({ photos: [...photos, ph] })}
          onClose={() => setCamera(false)}
        />
      ) : photos.length < MAX_PHOTOS ? (
        <button type="button" onClick={() => setCamera(true)} className={`${big} border-emerald-950 bg-emerald-800 text-white`}>📷 {t.photoTake}</button>
      ) : null}
      <ul className="grid grid-cols-4 gap-2">
        {photos.map((ph) => (
          <li key={ph.id} className="relative">
            <img src={ph.url} alt="" className="h-20 w-full rounded-lg border-2 border-stone-400 object-cover" />
            <button type="button" aria-label={p.removePhoto} onClick={() => set({ photos: photos.filter((x) => x.id !== ph.id) })} className="absolute -right-1 -top-1 h-8 w-8 rounded-full border-2 border-stone-800 bg-white text-lg font-bold">×</button>
          </li>
        ))}
      </ul>
      <p className="text-lg text-stone-700">{p.privacy}</p>

      <button type="button" onClick={() => dispatch({ type: 'FIELD_DONE' })} className={`${big} border-emerald-950 bg-emerald-800 text-white`}>{t.skipStep} →</button>
    </div>
  );
}
