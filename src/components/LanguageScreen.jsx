import { useState } from 'react';
import { ALL_LANGUAGES } from '../config/languages.js';
import { loadSavedLanguage } from '../lib/storage.js';

/**
 * 2-column native-script language picker.
 * Last-used language is pinned first.
 * Unreviewed languages show a small marker.
 */
export default function LanguageScreen({
  currentLang,
  onSelectLanguage,
  onTryDemo,
  onNavigateHash,
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const lastCode = loadSavedLanguage();

  const sortedLanguages = [...ALL_LANGUAGES].sort((a, b) => {
    if (a.code === lastCode) return -1;
    if (b.code === lastCode) return 1;
    return 0;
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="pt-2 text-center">
        <h1 className="text-3xl font-bold text-[#17231C]">{currentLang.ui.appName}</h1>
        <p className="mt-1 text-xl font-medium text-[#17231C]/80">
          {currentLang.ui.chooseLanguage}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {sortedLanguages.map((lang) => (
          <button
            key={lang.code}
            type="button"
            onClick={() => onSelectLanguage(lang.code)}
            className="flex min-h-[68px] flex-col items-center justify-center rounded-2xl border border-[#1F7A4D] bg-[#FAFAF7] px-3 py-3 text-center transition hover:bg-[#1F7A4D]/10 focus:outline-none focus:ring-4 focus:ring-[#1F7A4D]"
          >
            <span className="text-2xl font-bold text-[#17231C]">{lang.name}</span>
            {lang.reviewStatus === 'unreviewed' || lang.reviewStatus === 'unverified' ? (
              <span className="text-xl text-[#17231C]/60">({lang.reviewStatus})</span>
            ) : null}
          </button>
        ))}
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className="min-h-[56px] w-full rounded-xl border border-[#17231C]/20 bg-[#FAFAF7] px-4 py-2 text-xl font-medium text-[#17231C]"
        >
          {currentLang.ui.moreLabel || 'More'}
        </button>

        {moreOpen ? (
          <div className="mt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={onTryDemo}
              className="min-h-[56px] w-full rounded-xl border border-[#17231C]/20 bg-white px-4 py-2 text-xl font-medium text-[#17231C]"
            >
              {currentLang.ui.tryDemo}
            </button>
            <a
              href="#/check"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHash('#/check');
              }}
              className="flex min-h-[56px] items-center justify-center rounded-xl border border-[#17231C]/20 bg-white px-4 py-2 text-xl font-medium text-[#17231C]"
            >
              {currentLang.ui.voiceCheckLink}
            </a>
            <a
              href="#/reports"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHash('#/reports');
              }}
              className="flex min-h-[56px] items-center justify-center rounded-xl border border-[#17231C]/20 bg-white px-4 py-2 text-xl font-medium text-[#17231C]"
            >
              {currentLang.ui.myReportsLink}
            </a>
          </div>
        ) : null}
      </div>

      <footer className="pb-4 text-center text-xl text-[#17231C]/70">
        {currentLang.ui.disclaimer}
      </footer>
    </div>
  );
}
