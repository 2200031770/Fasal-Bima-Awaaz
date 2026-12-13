import { useEffect, useState } from 'react';
import { flowStrings } from '../config/flowStrings.js';
import { cloudStatus, getCloudConsent, setCloudConsent } from '../lib/cloudVoice.js';
import { speak, stopSpeaking } from '../lib/speech.js';

/** Step 2. Two obvious choices, spoken aloud. Never called "AI mode" or "manual mode". */
export default function ModeScreen({ lang, dispatch }) {
  const t = flowStrings(lang.code);
  const [consent, setConsent] = useState(getCloudConsent());
  const cloudAvailable = cloudStatus().stt || cloudStatus().tts;
  const needConsent = cloudAvailable && consent === null;

  useEffect(() => {
    speak(`${t.modeTitle} ${t.modeSub}`, lang.speechCode).catch(() => {});
    return () => stopSpeaking();
  }, [lang.code]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (mode) => {
    stopSpeaking();
    dispatch({ type: 'SELECT_MODE', mode });
  };

  const card = 'flex min-h-[120px] w-full flex-col items-start gap-2 rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-5 text-left text-white transition-transform hover:bg-emerald-900 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-2">
        <h2 className="text-3xl font-extrabold leading-snug text-stone-950">{t.modeTitle}</h2>
        <p className="text-2xl font-medium text-stone-800">{t.modeSub}</p>
      </section>

      {needConsent ? (
        <section role="dialog" aria-label={t.consent} className="flex flex-col gap-3 rounded-2xl border-2 border-amber-700 bg-amber-50 p-4">
          <p className="text-xl font-semibold text-amber-950">{t.consent}</p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => { setCloudConsent(true); setConsent('yes'); }} className="min-h-[60px] rounded-xl border-2 border-emerald-950 bg-emerald-800 px-3 text-xl font-bold text-white">
              {t.ok}
            </button>
            <button type="button" onClick={() => { setCloudConsent(false); setConsent('no'); }} className="min-h-[60px] rounded-xl border-2 border-stone-700 bg-white px-3 text-xl font-bold text-stone-950">
              {lang.ui.typeInstead}
            </button>
          </div>
        </section>
      ) : null}

      <button type="button" disabled={needConsent} onClick={() => choose('story')} className={card}>
        <span className="text-2xl font-extrabold">🎙️ {t.storyTitle}</span>
        <span className="text-xl font-medium text-emerald-50">{t.storyDesc}</span>
      </button>
      <button type="button" disabled={needConsent} onClick={() => choose('guided')} className={card}>
        <span className="text-2xl font-extrabold">☰ {t.guidedTitle}</span>
        <span className="text-xl font-medium text-emerald-50">{t.guidedDesc}</span>
      </button>
    </div>
  );
}
