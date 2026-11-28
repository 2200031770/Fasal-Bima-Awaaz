import { ALL_LANGUAGES } from '../config/languages.js';
import { listReports } from '../lib/storage.js';

/**
 * Full-screen language picker.
 * - All 10 Indian languages shown cleanly with native script first.
 * - No beta warnings.
 * - Saved reports shown only when the farmer already saved one on this device.
 */
export default function LanguageScreen({
  currentLang,
  onSelectLanguage,
  onTryDemo,
  onNavigateHash,
}) {
  const savedCount = listReports().length;

  return (
    <div className="flex flex-col gap-4">
      <div className="pt-2 pb-1 text-center">
        <h1 className="text-3xl font-extrabold text-emerald-900">🌾 {currentLang.ui.appName}</h1>
        <p className="mt-1 text-xl font-medium text-stone-800">
          {currentLang.ui.chooseLanguage}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {ALL_LANGUAGES.map((lang) => (
          <button
            key={lang.code}
            type="button"
            onClick={() => onSelectLanguage(lang.code)}
            className="flex min-h-[72px] w-full items-center justify-between rounded-2xl border-2 border-emerald-950 bg-emerald-800 px-5 py-4 text-left shadow-sm transition-transform hover:bg-emerald-900 active:scale-95"
          >
            <span className="text-2xl font-extrabold leading-tight text-white">
              {lang.name}
            </span>
            <span className="ml-3 shrink-0 text-xl font-medium text-emerald-100">
              {lang.englishName}
            </span>
          </button>
        ))}
      </div>

      {savedCount > 0 ? (
        <a
          href="#/reports"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHash('#/reports');
          }}
          className="flex min-h-[56px] w-full items-center justify-center rounded-2xl border-2 border-stone-800 bg-white px-4 py-3 text-xl font-bold text-stone-950 hover:bg-stone-100"
        >
          📋 {currentLang.ui.myReportsLink} ({savedCount})
        </a>
      ) : null}

      <div className="grid grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={onTryDemo}
          className="min-h-[56px] rounded-xl border-2 border-stone-400 bg-white px-3 py-2 text-xl font-semibold text-stone-900 hover:bg-stone-100"
        >
          {currentLang.ui.tryDemo}
        </button>
        <a
          href="#/check"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHash('#/check');
          }}
          className="flex min-h-[56px] items-center justify-center rounded-xl border-2 border-stone-400 bg-white px-3 py-2 text-center text-xl font-semibold text-stone-900 hover:bg-stone-100"
        >
          {currentLang.ui.voiceCheckLink}
        </a>
      </div>

      <p className="mt-1 pb-4 text-center text-xl font-medium text-stone-700">
        {currentLang.ui.disclaimer}
      </p>
    </div>
  );
}
