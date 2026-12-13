import { useEffect, useMemo, useRef, useState } from 'react';
import { proofStrings } from '../config/proofStrings.js';
import { checkPhotoFile } from '../lib/photoQuality.js';
import {
  MAX_PHOTOS,
  buildProofText,
  copyText,
  getLocation,
  shareProof,
  whatsappLink,
} from '../lib/evidence.js';

const fill = (tpl, vars) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));

/**
 * Photos + location + a time-stamped message the farmer can send. Everything stays on the phone
 * until the farmer taps a share button; this component never uploads anything itself.
 */
export default function ProofPack({ lang, englishRows, farmerName, stateName, eventTime, initialLocation = null, initialPhotos = [] }) {
  const s = useMemo(() => proofStrings(lang.code), [lang.code]);
  const [photos, setPhotos] = useState(() =>
    initialPhotos.map((ph, i) => ({ id: -(i + 1), file: ph.blob, url: URL.createObjectURL(ph.blob), status: ph.status || 'ok', verdict: ph.quality || 'unknown' }))
  ); // [{ id, file, url }]
  const [location, setLocation] = useState(initialLocation);
  const [locState, setLocState] = useState(initialLocation ? 'ok' : 'idle'); // idle | busy | ok | denied | failed | unsupported
  const [notice, setNotice] = useState('');
  const idRef = useRef(0);
  const inputRef = useRef(null);
  const photosRef = useRef([]);
  photosRef.current = photos;

  useEffect(
    () => () => {
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
    },
    []
  );

  // Only photos that passed the quality check, or that the farmer chose to keep, go into the message.
  const usable = photos.filter((p) => p.status === 'ok' || p.status === 'kept');

  const text = buildProofText({
    rows: englishRows,
    farmerName,
    stateName,
    location,
    photoCount: usable.length,
    eventTime,
    s: proofStrings('en'), // the message is English on purpose (bank and office staff read it)
  });

  const onPickPhotos = (e) => {
    const picked = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    setPhotos((prev) => {
      const room = MAX_PHOTOS - prev.length;
      const added = picked.slice(0, Math.max(0, room)).map((file) => {
        idRef.current += 1;
        return { id: idRef.current, file, url: URL.createObjectURL(file), status: 'checking', verdict: 'unknown' };
      });
      added.forEach((ph) => {
        checkPhotoFile(ph.file).then((r) => {
          const bad = r.verdict === 'blurry' || r.verdict === 'dark' || r.verdict === 'bright';
          setPhotos((cur) =>
            cur.map((x) => (x.id === ph.id ? { ...x, verdict: r.verdict, status: bad ? 'review' : 'ok' } : x))
          );
        });
      });
      return [...prev, ...added];
    });
  };

  const keepPhoto = (id) =>
    setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'kept' } : p)));

  const retakePhoto = (id) => {
    removePhoto(id);
    if (inputRef.current) inputRef.current.click();
  };

  const removePhoto = (id) => {
    setPhotos((prev) => {
      const gone = prev.find((p) => p.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return prev.filter((p) => p.id !== id);
    });
  };

  const onLocation = async () => {
    setNotice('');
    setLocState('busy');
    const r = await getLocation();
    if (r.error) {
      setLocation(null);
      setLocState(r.error === 'denied' ? 'denied' : r.error === 'unsupported' ? 'unsupported' : 'failed');
      return;
    }
    setLocation(r);
    setLocState('ok');
  };

  const onShare = async () => {
    const res = await shareProof({ text, files: usable.map((p) => p.file) });
    if (res === 'shared') setNotice(s.sharedOk);
    else if (res === 'unsupported') {
      // No share sheet (desktop browser): fall back to copying the text.
      setNotice((await copyText(text)) ? s.copied : '');
    }
  };

  const onCopy = async () => setNotice((await copyText(text)) ? s.copied : '');

  const locMessage =
    locState === 'busy'
      ? s.locating
      : locState === 'ok'
      ? fill(s.locationSaved, { m: Math.round(location?.accuracy || 0) })
      : locState === 'denied'
      ? s.locationDenied
      : locState === 'failed'
      ? s.locationFailed
      : locState === 'unsupported'
      ? s.locationUnsupported
      : '';

  const btn =
    'min-h-[56px] w-full rounded-xl border-2 border-stone-700 bg-white px-4 py-3 text-xl font-bold text-stone-950 hover:bg-stone-100';

  return (
    <section
      aria-label={s.title}
      className="flex flex-col gap-3 rounded-2xl border-2 border-sky-800 bg-sky-50 p-5 shadow-sm"
      data-testid="proof-pack"
    >
      <h2 className="text-2xl font-extrabold text-sky-950">{s.title}</h2>
      <p className="text-xl text-stone-900">{s.intro}</p>

      <div className="flex flex-col gap-2">
        <label className={`${btn} flex cursor-pointer items-center justify-center text-center`}>
          {s.addPhoto}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            onChange={onPickPhotos}
            disabled={photos.length >= MAX_PHOTOS}
            className="sr-only"
            ref={inputRef}
            data-testid="proof-photo-input"
          />
        </label>
        {photos.length > 0 ? (
          <>
            <p className="text-xl font-semibold text-stone-900">{fill(s.photoCount, { n: usable.length })}</p>
            <ul className="flex flex-col gap-3">
              {photos.map((p) => (
                <li key={p.id} className="flex flex-col gap-2">
                  <div className="relative w-fit">
                    <img src={p.url} alt="" className="h-20 w-20 rounded-lg border-2 border-stone-400 object-cover" />
                    <button
                      type="button"
                      aria-label={s.removePhoto}
                      onClick={() => removePhoto(p.id)}
                      className="absolute -right-2 -top-2 h-9 w-9 rounded-full border-2 border-stone-800 bg-white text-xl font-bold"
                    >
                      ×
                    </button>
                  </div>
                  {p.status === 'checking' ? (
                    <p role="status" className="text-lg text-stone-700">{s.photoChecking}</p>
                  ) : null}
                  {p.status === 'review' ? (
                    <div role="alert" data-testid="photo-review" className="motion-card flex flex-col gap-2 rounded-xl border-2 border-amber-700 bg-amber-50 p-3">
                      <p className="text-xl font-semibold text-amber-950">
                        {p.verdict === 'dark' ? s.photoDark : p.verdict === 'bright' ? s.photoBright : s.photoBlurry}
                      </p>
                      <button type="button" onClick={() => retakePhoto(p.id)} className={btn}>{s.photoRetake}</button>
                      <button type="button" onClick={() => keepPhoto(p.id)} className={btn}>{s.photoKeep}</button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
            <p className="text-lg text-stone-700">{s.photoIsCrop}</p>
          </>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <button type="button" onClick={onLocation} disabled={locState === 'busy'} className={btn}>
          {s.addLocation}
        </button>
        {locMessage ? (
          <p role="status" className="text-xl font-semibold text-stone-900">
            {locMessage}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onShare}
          className="min-h-[60px] w-full rounded-2xl border-2 border-sky-950 bg-sky-800 px-5 py-3 text-xl font-bold text-white hover:bg-sky-900"
        >
          {s.share}
        </button>
        <a href={whatsappLink(text)} target="_blank" rel="noopener noreferrer" className={`${btn} flex items-center justify-center text-center`}>
          {s.whatsapp}
        </a>
        <button type="button" onClick={onCopy} className={btn}>
          {s.copy}
        </button>
        {notice ? (
          <p role="status" className="text-xl font-semibold text-emerald-900">
            {notice}
          </p>
        ) : null}
      </div>

      <details className="rounded-xl border border-sky-300 bg-white">
        <summary className="min-h-[56px] cursor-pointer px-4 py-3 text-xl font-semibold text-stone-800">{s.preview}</summary>
        <pre className="whitespace-pre-wrap break-words px-4 pb-4 text-lg text-stone-900" data-testid="proof-text">
          {text}
        </pre>
      </details>

      <p className="text-lg text-stone-700">{s.privacy}</p>
    </section>
  );
}
