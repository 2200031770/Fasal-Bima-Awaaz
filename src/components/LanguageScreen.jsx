import { useState } from 'react';
import { FULL_LANGUAGES, BETA_LANGUAGES } from '../config/languages.js';
import Banner from './Banner.jsx';

export default function LanguageScreen({
  currentLang,
  onSelectLanguage,
  onTryDemo,
  onNavigateHash,
}) {
  const [selectedBeta, setSelectedBeta] = useState(null);

  const handleBetaTap = (lang) => {
    setSelectedBeta(lang.code);
    onSelectLanguage(lang.code);
  };

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h2 className="text-2xl font-bold text-stone-950">
          {currentLang.ui.chooseLanguage}
        </h2>
        <p className="text-xl text-stone-800">{currentLang.ui.tagline}</p>
      </section>

      <section className="space-y-3" aria-label={currentLang.ui.fullLanguagesLabel}>
        <p className="text-xl font-semibold text-stone-800">
          {currentLang.ui.fullLanguagesLabel}
        </p>
        <div className="grid grid-cols-1 gap-3">
          {FULL_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => onSelectLanguage(lang.code)}
              className="flex min-h-[68px] w-full items-center justify-between rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-4 text-left text-2xl font-bold text-white shadow-sm hover:bg-emerald-900"
            >
              <span>{lang.name}</span>
              <span className="text-xl font-medium text-emerald-100">
                {lang.englishName}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3" aria-label={currentLang.ui.betaLanguagesLabel}>
        <p className="text-xl font-semibold text-stone-800">
          {currentLang.ui.betaLanguagesLabel}
        </p>
        <Banner tone="warning">
          {currentLang.ui.betaNotice}
        </Banner>
        <div className="grid grid-cols-2 gap-3">
          {BETA_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleBetaTap(lang)}
              className={`flex min-h-[56px] flex-col items-start justify-center rounded-xl border-2 px-4 py-3 text-left text-xl font-semibold transition ${
                selectedBeta === lang.code
                  ? 'border-emerald-900 bg-emerald-100 text-stone-950'
                  : 'border-stone-700 bg-white text-stone-950 hover:bg-stone-100'
              }`}
            >
              <span>{lang.name}</span>
              <span className="text-xl font-normal text-stone-700">
                {lang.englishName}
              </span>
            </button>
          ))}
        </div>
      </section>

      <nav className="grid grid-cols-1 gap-3 pt-2" aria-label="Utilities">
        <button
          type="button"
          onClick={onTryDemo}
          className="min-h-[56px] w-full rounded-xl border-2 border-sky-900 bg-sky-50 px-4 py-3 text-xl font-bold text-sky-950 hover:bg-sky-100"
        >
          {currentLang.ui.tryDemo}
        </button>
        <div className="grid grid-cols-2 gap-3">
          <a
            href="#/check"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHash('#/check');
            }}
            className="flex min-h-[56px] items-center justify-center rounded-xl border-2 border-stone-700 bg-white px-3 py-3 text-center text-xl font-semibold text-stone-950 hover:bg-stone-100"
          >
            {currentLang.ui.voiceCheckLink}
          </a>
          <a
            href="#/reports"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHash('#/reports');
            }}
            className="flex min-h-[56px] items-center justify-center rounded-xl border-2 border-stone-700 bg-white px-3 py-3 text-center text-xl font-semibold text-stone-950 hover:bg-stone-100"
          >
            {currentLang.ui.myReportsLink}
          </a>
        </div>
      </nav>
    </div>
  );
}
