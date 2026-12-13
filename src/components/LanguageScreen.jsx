import { useEffect, useState } from 'react';
import { ALL_LANGUAGES, getLanguage } from '../config/languages.js';
import { flowStrings } from '../config/flowStrings.js';
import { listReports, loadSavedLanguage } from '../lib/storage.js';
import { suggestLanguage } from '../lib/suggestLanguage.js';
import { speak, stopSpeaking } from '../lib/speech.js';
import CropArt from './CropArt.jsx';

/**
 * Step 1. Suggest a language (saved choice first, then the phone's own language setting), ask the
 * farmer to confirm it, and let him pick any of the 10 instead. The suggestion is never forced.
 * IP address is deliberately NOT used: it says where a phone is, not which language its owner speaks.
 */
export default function LanguageScreen({ currentLang, onSelectLanguage, onTryDemo, onNavigateHash }) {
  const savedCount = listReports().length;
  const codes = ALL_LANGUAGES.map((l) => l.code);
  const suggested = loadSavedLanguage() || suggestLanguage(codes);
  const [showList, setShowList] = useState(!suggested);
  const sug = suggested ? getLanguage(suggested) : null;

  // Say the question in the suggested language. Browsers may block this before the first tap; that is fine, there is a 🔊 button.
  useEffect(() => {
    if (sug && !showList) speak(flowStrings(sug.code).askLanguage, sug.speechCode).catch(() => {});
    return () => stopSpeaking();
  }, [sug, showList]);

  const ordered = sug ? [sug, ...ALL_LANGUAGES.filter((l) => l.code !== sug.code)] : ALL_LANGUAGES;

  if (sug && !showList) {
    const t = flowStrings(sug.code);
    return (
      <div className="flex flex-col gap-4">
        <div className="pt-2 text-center">
          <CropArt className="mx-auto mb-2 h-16 w-24 text-emerald-800" />
          <h1 className="text-3xl font-extrabold text-emerald-900">🌾 {sug.ui.appName}</h1>
        </div>
        <section className="flex flex-col gap-4 rounded-2xl border-2 border-stone-300 bg-white p-5">
          <p className="text-3xl font-extrabold leading-snug text-stone-950">{t.askLanguage}</p>
          <button
            type="button"
            aria-label="🔊"
            onClick={() => speak(t.askLanguage, sug.speechCode)}
            className="min-h-[56px] self-start rounded-xl border-2 border-stone-400 bg-stone-50 px-4 text-2xl"
          >
            🔊
          </button>
          <button
            type="button"
            onClick={() => onSelectLanguage(sug.code)}
            className="min-h-[72px] w-full rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-4 text-2xl font-extrabold text-white hover:bg-emerald-900 active:scale-95"
          >
            {t.yes}, {sug.name}
          </button>
          <button
            type="button"
            onClick={() => setShowList(true)}
            className="min-h-[60px] w-full rounded-2xl border-2 border-stone-700 bg-white px-5 py-3 text-xl font-bold text-stone-950 hover:bg-stone-100"
          >
            {t.otherLanguage}
          </button>
        </section>
        <p className="pb-4 text-center text-xl font-medium text-stone-700">{currentLang.ui.disclaimer}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="pt-2 pb-1 text-center">
        <CropArt className="mx-auto mb-2 h-16 w-24 text-emerald-800" />
        <h1 className="text-3xl font-extrabold text-emerald-900">🌾 {currentLang.ui.appName}</h1>
        <p className="mt-1 text-xl font-medium text-stone-800">{currentLang.ui.chooseLanguage}</p>
      </div>

      <div className="flex flex-col gap-3">
        {ordered.map((lang) => (
          <button
            key={lang.code}
            type="button"
            onClick={() => onSelectLanguage(lang.code)}
            className="flex min-h-[72px] w-full items-center justify-between rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-4 text-left shadow-sm transition-transform hover:bg-emerald-900 active:scale-95"
          >
            <span className="text-2xl font-extrabold leading-tight text-white">
              {lang.code === suggested ? '✓ ' : ''}{lang.name}
            </span>
            <span className="ml-3 shrink-0 text-xl font-medium text-emerald-100">{lang.englishName}</span>
          </button>
        ))}
      </div>

      {savedCount > 0 ? (
        <a
          href="#/reports"
          onClick={(e) => { e.preventDefault(); onNavigateHash('#/reports'); }}
          className="flex min-h-[56px] w-full items-center justify-center rounded-2xl border-2 border-stone-800 bg-white px-4 py-3 text-xl font-bold text-stone-950 hover:bg-stone-100"
        >
          📋 {currentLang.ui.myReportsLink} ({savedCount})
        </a>
      ) : null}

      <div className="grid grid-cols-2 gap-3 pt-1">
        <button type="button" onClick={onTryDemo} className="min-h-[56px] rounded-xl border-2 border-stone-400 bg-white px-3 py-2 text-xl font-semibold text-stone-900 hover:bg-stone-100">
          {currentLang.ui.tryDemo}
        </button>
        <a
          href="#/check"
          onClick={(e) => { e.preventDefault(); onNavigateHash('#/check'); }}
          className="flex min-h-[56px] items-center justify-center rounded-xl border-2 border-stone-400 bg-white px-3 py-2 text-center text-xl font-semibold text-stone-900 hover:bg-stone-100"
        >
          {currentLang.ui.voiceCheckLink}
        </a>
      </div>
      <p className="mt-1 pb-4 text-center text-xl font-medium text-stone-700">{currentLang.ui.disclaimer}</p>
    </div>
  );
}
