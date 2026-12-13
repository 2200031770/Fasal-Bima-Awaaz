import { useEffect, useRef, useState } from 'react';
import { flowStrings } from '../config/flowStrings.js';
import { proofStrings } from '../config/proofStrings.js';
import { checkPhotoFile } from '../lib/photoQuality.js';

/**
 * Rear-camera capture. The camera is asked for only when this component opens (never at app start),
 * prefers the back camera, shows a live preview, a still preview with retake, and always releases the
 * camera. If the camera cannot open, a normal file picker is offered (its capture hint is only a hint:
 * a phone may still open the front camera).
 * The quality check only measures blur and brightness. It does NOT recognise crops or damage; the
 * farmer confirms the photo shows his crop, and the photo is marked visualRelevance "unverified".
 */
export default function CameraCapture({ lang, onPhoto, onClose, getGps }) {
  const t = flowStrings(lang.code);
  const p = proofStrings(lang.code);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [facing, setFacing] = useState('environment');
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState('opening'); // opening | live | review | failed
  const [shot, setShot] = useState(null); // { blob, url, verdict }

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setState('failed');
      try {
        stopStream();
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing } }, audio: false });
        if (cancelled) return stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setState('live');
      } catch {
        if (!cancelled) setState('failed');
      }
    })();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [facing, attempt]);

  useEffect(() => () => shot && URL.revokeObjectURL(shot.url), [shot]);

  const snap = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    c.toBlob(async (blob) => {
      if (!blob) return;
      stopStream();
      const q = await checkPhotoFile(blob);
      setShot({ blob, url: URL.createObjectURL(blob), verdict: q.verdict });
      setState('review');
    }, 'image/jpeg', 0.9);
  };

  const fromFile = async (e) => {
    const f = Array.from(e.target.files || []).find((x) => x.type.startsWith('image/'));
    e.target.value = '';
    if (!f) return;
    const q = await checkPhotoFile(f);
    setShot({ blob: f, url: URL.createObjectURL(f), verdict: q.verdict });
    setState('review');
  };

  const use = (kept) => {
    onPhoto({
      id: `photo_${Date.now()}`,
      blob: shot.blob,
      url: shot.url,
      takenAt: new Date().toISOString(), // the phone's clock; not independently verified
      gps: getGps ? getGps() : null,
      quality: shot.verdict,
      status: shot.verdict === 'ok' || shot.verdict === 'unknown' ? 'ok' : kept ? 'kept' : 'ok',
      farmerConfirmedCrop: true,
      visualRelevance: 'unverified',
    });
    setShot(null);
    onClose();
  };

  const again = () => {
    if (shot) URL.revokeObjectURL(shot.url);
    setShot(null);
    setState('opening');
    setAttempt((n) => n + 1); // re-runs the effect, which reopens the camera
  };

  const bad = shot && (shot.verdict === 'blurry' || shot.verdict === 'dark' || shot.verdict === 'bright');
  const big = 'min-h-[64px] w-full rounded-2xl border-2 px-4 py-3 text-xl font-bold';

  return (
    <section className="flex flex-col gap-3 rounded-2xl border-2 border-stone-400 bg-white p-4" aria-label={t.photoTake}>
      {state !== 'review' ? (
        <video ref={videoRef} playsInline muted className={`w-full rounded-xl bg-black ${state === 'live' ? '' : 'hidden'}`} />
      ) : (
        <img src={shot.url} alt="" className="w-full rounded-xl border-2 border-stone-400" />
      )}
      {state === 'opening' ? <p role="status" className="text-xl">…</p> : null}
      {state === 'failed' ? <p role="alert" className="rounded-xl bg-amber-50 p-3 text-xl font-semibold text-amber-950">{t.noCamera}</p> : null}

      {state === 'live' ? (
        <>
          <button type="button" onClick={snap} className={`${big} border-emerald-950 bg-emerald-800 text-white`}>📷 {t.photoTake}</button>
          <button type="button" onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))} className={`${big} border-stone-600 bg-white text-stone-950`}>🔄 {t.switchCamera}</button>
        </>
      ) : null}

      {state === 'review' ? (
        <>
          {bad ? (
            <p role="alert" className="rounded-xl border-2 border-amber-700 bg-amber-50 p-3 text-xl font-semibold text-amber-950">
              {shot.verdict === 'dark' ? p.photoDark : shot.verdict === 'bright' ? p.photoBright : p.photoBlurry}
            </p>
          ) : (
            <p className="text-xl font-semibold text-stone-900">{p.photoIsCrop}</p>
          )}
          <button type="button" onClick={again} className={`${big} border-stone-600 bg-white text-stone-950`}>↺ {t.photoAgain}</button>
          <button type="button" onClick={() => use(true)} className={`${big} border-emerald-950 bg-emerald-800 text-white`}>✓ {t.photoUse}</button>
        </>
      ) : null}

      {state === 'failed' ? (
        <label className={`${big} flex cursor-pointer items-center justify-center border-emerald-950 bg-emerald-800 text-center text-white`}>
          📁 {t.pickPhoto}
          <input type="file" accept="image/*" capture="environment" onChange={fromFile} className="sr-only" />
        </label>
      ) : null}

      <button type="button" onClick={() => { stopStream(); onClose(); }} className="min-h-[56px] rounded-xl px-4 py-2 text-xl font-semibold text-stone-700 underline underline-offset-4">{lang.ui.back}</button>
    </section>
  );
}
