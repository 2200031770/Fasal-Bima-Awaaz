import { useEffect, useReducer, useRef, useState } from 'react';
import { getLanguage } from './config/languages.js';
import { createInitialState, flowReducer } from './flow/flowReducer.js';
import { loadSavedLanguage, saveLanguagePreference } from './lib/storage.js';
import { speak, stopListening, stopSpeaking } from './lib/speech.js';
import Banner from './components/Banner.jsx';
import LanguageScreen from './components/LanguageScreen.jsx';
import StartScreen from './components/StartScreen.jsx';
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

  const onLanguageScreen = state.step === 'language' && hash === '';

  return (
    <div className="min-h-screen bg-stone-50 text-stone-950">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 py-4">
        {!onLanguageScreen ? (
          <header className="mb-4 flex items-center justify-between gap-3 border-b-2 border-stone-200 pb-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-emerald-900">
              🌾 {lang.ui.appName}
            </h1>
            <button
              type="button"
              onClick={() => {
                stopListening();
                stopSpeaking();
                navigateHash('');
                dispatch({ type: 'RESET', languageCode: state.languageCode });
              }}
              aria-label={lang.ui.changeLanguage}
              className="min-h-[56px] shrink-0 rounded-xl border-2 border-stone-700 bg-white px-4 py-2 text-xl font-bold text-stone-950 hover:bg-stone-100"
            >
              🌐 {lang.ui.changeLanguage}
            </button>
          </header>
        ) : null}

        {!onLanguageScreen ? (
          <Banner tone="disclaimer">{lang.ui.disclaimer}</Banner>
        ) : null}

        {state.isDemo && hash === '' && state.step === 'summary' ? (
          <div className="mt-3">
            <Banner tone="demo">{lang.ui.demoBanner}</Banner>
          </div>
        ) : null}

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
              onTryDemo={handleTryDemo}
              onNavigateHash={navigateHash}
            />
          ) : state.step === 'start' ? (
            <StartScreen
              lang={lang}
              onStart={() => dispatch({ type: 'START_SESSION' })}
              onBack={() => dispatch({ type: 'RESET', languageCode: state.languageCode })}
            />
          ) : state.step === 'question' ? (
            <QuestionScreen
              state={state}
              lang={lang}
              dispatch={dispatch}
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

        {!onLanguageScreen ? (
          <footer className="mt-6 flex gap-3 border-t-2 border-stone-200 pt-3 text-xl">
            <a
              href="#/check"
              onClick={(e) => {
                e.preventDefault();
                navigateHash('#/check');
              }}
              className="flex min-h-[56px] flex-1 items-center justify-center rounded-xl border-2 border-stone-400 bg-white px-3 py-2 text-center font-semibold text-stone-900 hover:bg-stone-100"
            >
              🎤 {lang.ui.voiceCheckLink}
            </a>
            <a
              href="#/reports"
              onClick={(e) => {
                e.preventDefault();
                navigateHash('#/reports');
              }}
              className="flex min-h-[56px] flex-1 items-center justify-center rounded-xl border-2 border-stone-400 bg-white px-3 py-2 text-center font-semibold text-stone-900 hover:bg-stone-100"
            >
              📋 {lang.ui.myReportsLink}
            </a>
          </footer>
        ) : null}
      </div>
    </div>
  );
}
