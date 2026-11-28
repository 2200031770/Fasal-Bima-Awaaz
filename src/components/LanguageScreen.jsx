import { ALL_LANGUAGES } from '../config/languages.js';

/**
 * Full-screen language picker.
 * - One big button per language, all 10 in a flat list (no beta split, no warnings).
 * - Native script name large, English name small below it.
 * - No demo / voice-check / reports links here — accessed via app header.
 * - Tap target ≥ 68 px, text ≥ 20 px, high-contrast green on white.
 */
export default function LanguageScreen({ currentLang, onSelectLanguage }) {
  return (
    <div className="flex flex-col gap-4">
      {/* Title */}
      <div className="text-center pt-2 pb-1">
        <p className="text-3xl font-extrabold text-emerald-900">🌾 Fasal Bima Awaaz</p>
        <p className="text-xl text-stone-700 mt-1">
          {currentLang.ui.chooseLanguage}
        </p>
      </div>

      {/* Language buttons — all 10, full status */}
      <div className="flex flex-col gap-3">
        {ALL_LANGUAGES.map((lang) => (
          <button
            key={lang.code}
            type="button"
            onClick={() => onSelectLanguage(lang.code)}
            className="flex min-h-[72px] w-full items-center justify-between rounded-2xl border-2 border-emerald-900 bg-emerald-800 px-5 py-4 text-left shadow-sm hover:bg-emerald-700 active:scale-95 transition-transform"
          >
            <span className="text-2xl font-extrabold text-white leading-tight">
              {lang.name}
            </span>
            <span className="text-lg font-medium text-emerald-100 shrink-0 ml-3">
              {lang.englishName}
            </span>
          </button>
        ))}
      </div>

      {/* Disclaimer at bottom */}
      <p className="text-center text-lg text-stone-600 mt-2 pb-4">
        {currentLang.ui.disclaimer}
      </p>
    </div>
  );
}
