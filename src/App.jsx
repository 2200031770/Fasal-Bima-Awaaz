import { useEffect, useReducer, useRef, useState } from 'react';
import { getLanguage } from './config/languages.js';
import { createInitialState, flowReducer } from './flow/flowReducer.js';
import { loadSavedLanguage, saveLanguagePreference } from './lib/storage.js';
import RecordScreen from './components/RecordScreen.jsx';
import { speak, stopListening, stopSpeaking } from './lib/speech.js';
import { prefetchCloudSpeech } from './lib/cloudVoice.js';
import Banner from './components/Banner.jsx';
import LanguageScreen from './components/LanguageScreen.jsx';
import QuestionScreen from './components/QuestionScreen.jsx';
import ModeScreen from './components/ModeScreen.jsx';
import StoryScreen from './components/StoryScreen.jsx';
import UnderstoodScreen from './components/UnderstoodScreen.jsx';
import FieldScreen from './components/FieldScreen.jsx';
import { cloudStatus, transcribeWav } from './lib/cloudVoice.js';
import { drainOutbox, listClips } from './lib/outbox.js';
import { flowStrings } from './config/flowStrings.js';
import SummaryScreen from './components/SummaryScreen.jsx';
import ReportsScreen from './components/ReportsScreen.jsx';
import VoiceCheckScreen from './components/VoiceCheckScreen.jsx';
import { useOnline } from './lib/useOnline.js';
import { proofStrings } from './config/proofStrings.js';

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
  const online = useOnline();

  // When the internet (and the speech backend) is back, send recordings that were saved on the phone.
  // Words are only added to the story when a real transcript comes back. Nothing is made up.
  useEffect(() => {
    if (!online) return undefined;
    let stop = false;
    const run = async () => {
      if (stop || !cloudStatus().stt) return;
      try {
        await drainOutbox({
          transcribe: (wav, code, hint) => transcribeWav(wav, code, { hint }),
          onResult: (clip, heard) => dispatch({ type: 'CLIP_TRANSCRIBED', clipId: clip.id, text: heard.transcript, engine: heard.provider, model: heard.model }),
        });
      } catch {
        // IndexedDB unavailable: nothing was queued, nothing to send.
      }
    };
    run();
    const timer = setInterval(run, 15000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [online]);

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
    dispatch({ type: 'SELECT_LANGUAGE', languageCode: chosen.code, nextStep: 'mode' });
    if (hash) navigateHash('');
    // User tap satisfies browser speech gesture requirement.
    greetingPromiseRef.current = speak(chosen.greeting, chosen.speechCode);
    // Warm the cloud voice cache so the questions start without a wait.
    prefetchCloudSpeech(Object.values(chosen.questions || {}), chosen.speechCode);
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
    <div className="harvest-bg min-h-screen bg-stone-50 text-stone-950">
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

        {!online ? (
          <div className="mt-3 motion-card">
            <Banner tone="warning" live>
              📴 {proofStrings(lang.code).offlineNotice}
            </Banner>
          </div>
        ) : null}

        {state.story.reviewReady && state.step !== 'story' ? (
          <div className="mt-3">
            <Banner tone="warning" live>
              {flowStrings(lang.code).pendingTitle}: ✓
              <button type="button" onClick={() => dispatch({ type: 'REVIEW_STORY' })} className="ml-3 min-h-[48px] rounded-lg border-2 border-stone-800 bg-white px-3 font-bold">
                {flowStrings(lang.code).addMore}
              </button>
            </Banner>
          </div>
        ) : null}

        {state.isDemo && hash === '' && state.step === 'summary' ? (
          <div className="mt-3">
            <Banner tone="demo">{lang.ui.demoBanner}</Banner>
          </div>
        ) : null}

        <main key={hash || state.step} className="app-screen mt-4 flex-1">
          {hash === '#/record' ? (
            <RecordScreen />
          ) : hash === '#/check' ? (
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
          ) : state.step === 'mode' ? (
            <ModeScreen lang={lang} dispatch={dispatch} />
          ) : state.step === 'story' ? (
            <StoryScreen state={state} lang={lang} dispatch={dispatch} />
          ) : state.step === 'understood' ? (
            <UnderstoodScreen state={state} lang={lang} dispatch={dispatch} />
          ) : state.step === 'field' ? (
            <FieldScreen state={state} lang={lang} dispatch={dispatch} />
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
