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
    if (typeof window !== 'undefined') {
      window.location.hash = nextHash;
    }
    setHash(nextHash);
  };

  const handleSelectLanguage = (code) => {
    const chosen = getLanguage(code);
    saveLanguagePreference(chosen.code);
    dispatch({ type: 'SELECT_LANGUAGE', languageCode: chosen.code });
    if (hash) {
      navigateHash('');
    }
    // User tap on language button satisfies browser speech gesture requirement.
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

  const showLanguageButton = hash !== '' || state.step !== 'language';

  return (
    <div className="min-h-screen bg-stone-50 text-stone-950">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-between px-4 py-4">
        <div className="space-y-4">
          <header className="flex items-center justify-between gap-3 border-b-2 border-stone-300 pb-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-emerald-900">
              {lang.ui.appName}
            </h1>
            {showLanguageButton ? (
              <button
                type="button"
                onClick={() => {
                  stopListening();
                  stopSpeaking();
                  navigateHash('');
                  dispatch({ type: 'RESET', languageCode: state.languageCode });
                }}
                className="min-h-[56px] shrink-0 rounded-xl border-2 border-stone-700 bg-white px-4 py-2 text-xl font-semibold text-stone-950 hover:bg-stone-100"
              >
                {lang.ui.changeLanguage}
              </button>
            ) : null}
          </header>

          <Banner tone="disclaimer">{lang.ui.disclaimer}</Banner>

          {state.isDemo && hash === '' && state.step === 'summary' ? (
            <Banner tone="demo">{lang.ui.demoBanner}</Banner>
          ) : null}

          <main className="space-y-4">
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
        </div>

        <footer className="mt-6 pt-4">
          <Banner tone="disclaimer">{lang.ui.disclaimer}</Banner>
        </footer>
      </div>
    </div>
  );
}
