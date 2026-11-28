import { useEffect, useReducer, useRef, useState } from 'react';
import { getLanguage } from './config/languages.js';
import { createInitialState, flowReducer } from './flow/flowReducer.js';
import { loadSavedLanguage, saveLanguagePreference } from './lib/storage.js';
import { speak, stopListening, stopSpeaking } from './lib/speech.js';
import Banner from './components/Banner.jsx';
import LanguageScreen from './components/LanguageScreen.jsx';
import QuestionScreen from './components/QuestionScreen.jsx';
import SummaryScreen from './components/SummaryScreen.jsx';
import ReportsScreen from './components/ReportsScreen.jsx';
import VoiceCheckScreen from './components/VoiceCheckScreen.jsx';

function getInitialHash() {
  if (typeof window === 'undefined') return '';
  return window.location.hash || '';
}

export default function App() {
  const [hash, setHash] = useState(getInitialHash);
  const greetingPromiseRef = useRef(null);
  const [state, dispatch] = useReducer(
    flowReducer,
    undefined,
    () => createInitialState(loadSavedLanguage() || 'en')
  );

  const lang = getLanguage(state.languageCode);

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash || '');
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang.speechCode;
    }
  }, [lang.speechCode]);

  const navigateHash = (nextHash) => {
    stopListening();
    stopSpeaking();
    if (typeof window !== 'undefined') window.location.hash = nextHash;
    setHash(nextHash);
  };

  const handleSelectLanguage = (code) => {
    const chosen = getLanguage(code);
    saveLanguagePreference(chosen.code);
    dispatch({ type: 'SELECT_LANGUAGE', languageCode: chosen.code });
    if (hash) navigateHash('');
    // User tap satisfies browser speech gesture requirement.
    greetingPromiseRef.current = speak(chosen.greeting, chosen.speechCode);
  };

  const handleTryDemo = () => {
    const now = new Date();
    const demoEvent = new Date(now.getTime() - 26 * 3600 * 1000).toISOString();
    dispatch({
      type: 'LOAD_DEMO',
      report: {
        language: state.languageCode,
        name: 'Demo Farmer',
        state: 'Telangana',
        damageType: 'hail',
        when: { dayOffset: 1, hour: 22 },
        eventTime: demoEvent,
        crop: 'Paddy',
        plot: '142/3',
        policy: 'DEMO2026001',
        phone: '9000000000',
        bankName: 'State Bank of India',
        bankLast4: '1234',
        missing: [],
      },
    });
  };

  const handleOpenSavedReport = (report) => {
    dispatch({ type: 'LOAD_REPORT', report });
    navigateHash('');
  };

  // On the language screen: show a full-screen picker with no header clutter.
  const onLanguageScreen = state.step === 'language' && hash === '';

  return (
    <div className="min-h-screen bg-stone-50 text-stone-950">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 py-4">

        {/* ── Header (hidden on language screen for cleaner full-screen feel) ── */}
        {!onLanguageScreen ? (
          <header className="flex items-center justify-between gap-3 border-b-2 border-stone-200 pb-3 mb-4">
            <h1 className="text-2xl font-extrabold tracking-tight text-emerald-900">
              🌾 {lang.ui.appName}
            </h1>
            <div className="flex items-center gap-2">
              {/* Demo report shortcut (small, secondary) */}
              {state.step !== 'summary' ? (
                <button
                  type="button"
                  onClick={handleTryDemo}
                  className="min-h-[44px] rounded-xl border-2 border-stone-300 bg-white px-3 py-1 text-lg font-medium text-stone-700 hover:bg-stone-100"
                  title={lang.ui.tryDemo}
                >
                  🗒
                </button>
              ) : null}
              {/* Change language / home button */}
              <button
                type="button"
                onClick={() => {
                  stopListening();
                  stopSpeaking();
                  navigateHash('');
                  dispatch({ type: 'RESET', languageCode: state.languageCode });
                }}
                className="min-h-[44px] rounded-xl border-2 border-stone-300 bg-white px-3 py-1 text-lg font-medium text-stone-700 hover:bg-stone-100"
                title={lang.ui.changeLanguage}
              >
                🌐
              </button>
            </div>
          </header>
        ) : null}

        {/* One disclaimer banner — only on question/summary screens */}
        {!onLanguageScreen ? (
          <Banner tone="disclaimer">{lang.ui.disclaimer}</Banner>
        ) : null}

        {/* Demo mode notice */}
        {state.isDemo && hash === '' && state.step === 'summary' ? (
          <Banner tone="demo">{lang.ui.demoBanner}</Banner>
        ) : null}

        {/* ── Main content ── */}
        <main className="mt-4 flex-1">
          {hash === '#/check' ? (
            <VoiceCheckScreen lang={lang} onBackHome={() => navigateHash('')} />
          ) : hash === '#/reports' ? (
            <ReportsScreen
              lang={lang}
              onOpenReport={handleOpenSavedReport}
              onBackHome={() => navigateHash('')}
            />
          ) : state.step === 'language' ? (
            <LanguageScreen
              currentLang={lang}
              onSelectLanguage={handleSelectLanguage}
            />
          ) : state.step === 'question' ? (
            <QuestionScreen
              state={state}
              lang={lang}
              dispatch={dispatch}
              greetingPromiseRef={greetingPromiseRef}
            />
          ) : (
            <SummaryScreen
              state={state}
              lang={lang}
              dispatch={dispatch}
              onStartNew={() => dispatch({ type: 'RESET', languageCode: state.languageCode })}
              onOpenReports={() => navigateHash('#/reports')}
            />
          )}
        </main>

        {/* Footer: voice-check + reports links, always visible */}
        {!onLanguageScreen ? (
          <footer className="mt-6 flex gap-3 border-t-2 border-stone-200 pt-3 text-lg">
            <a
              href="#/check"
              onClick={(e) => { e.preventDefault(); navigateHash('#/check'); }}
              className="flex-1 text-center min-h-[44px] flex items-center justify-center rounded-xl border-2 border-stone-200 bg-white py-2 font-medium text-stone-600 hover:bg-stone-100"
            >
              🎤 {lang.ui.voiceCheckLink}
            </a>
            <a
              href="#/reports"
              onClick={(e) => { e.preventDefault(); navigateHash('#/reports'); }}
              className="flex-1 text-center min-h-[44px] flex items-center justify-center rounded-xl border-2 border-stone-200 bg-white py-2 font-medium text-stone-600 hover:bg-stone-100"
            >
              📋 {lang.ui.myReportsLink}
            </a>
          </footer>
        ) : null}
      </div>
    </div>
  );
}
