// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, useReducer } from 'react';
import { createRoot } from 'react-dom/client';

vi.mock('../src/lib/speech.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    listen: vi.fn(),
    speak: vi.fn(async () => ({ spoken: true })),
    stopListening: vi.fn(),
    stopSpeaking: vi.fn(),
    isRecognitionSupported: () => true,
    isSecureContext: () => true,
  };
});

import * as speech from '../src/lib/speech.js';
import QuestionScreen from '../src/components/QuestionScreen.jsx';
import { createInitialState, flowReducer, QUESTION_ORDER } from '../src/flow/flowReducer.js';
import { getLanguage } from '../src/config/languages.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const lang = getLanguage('en');
let container;
let root;
let latest;

function Harness({ startKey }) {
  const [state, dispatch] = useReducer(flowReducer, null, () => ({
    ...createInitialState('en'),
    step: 'question',
    questionIndex: QUESTION_ORDER.indexOf(startKey),
  }));
  latest = state;
  return <QuestionScreen state={state} lang={lang} dispatch={dispatch} greetingPromiseRef={{ current: null }} />;
}

async function mount(startKey) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(<Harness startKey={startKey} />);
  });
}

async function until(cond, ms = 5000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (cond()) return true;
    await act(async () => {
      await new Promise((r) => setTimeout(r, 25));
    });
  }
  return cond();
}

const said = () => speech.speak.mock.calls.map((c) => c[0]);

beforeEach(() => {
  speech.listen.mockReset();
  speech.speak.mockClear();
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe('conversation mode (QuestionScreen)', () => {
  it('starts listening by itself after the question is spoken (no tap)', async () => {
    speech.listen.mockResolvedValue({ transcript: '', alternatives: [], error: 'no-speech' });
    await mount('damageType');
    expect(await until(() => speech.listen.mock.calls.length >= 1)).toBe(true);
    expect(said()[0]).toBe(lang.questions.damageType);
  });

  it('keeps a partly said phone number and asks only for the rest', async () => {
    speech.listen
      .mockResolvedValueOnce({ transcript: '9 8 7 6 5', alternatives: ['9 8 7 6 5'], error: null })
      .mockResolvedValueOnce({ transcript: '9 8 7 6 5 4 3 2 1 0', alternatives: ['9 8 7 6 5 4 3 2 1 0'], error: null })
      .mockResolvedValueOnce({ transcript: 'yes', alternatives: ['yes'], error: null });
    await mount('phone');
    expect(await until(() => latest.answers.phone === '9876543210')).toBe(true);
    // second listen continued from the first part
    expect(speech.listen.mock.calls[1][1].carry).toBe('9 8 7 6 5');
    expect(speech.listen.mock.calls[1][1].mode).toBe('digits');
    expect(said().some((t) => t.includes('9, 8, 7, 6, 5') && t.includes('remaining'))).toBe(true);
    // confirmed by voice ("yes"), flow moved on to the next question
    expect(latest.questionIndex).toBe(QUESTION_ORDER.indexOf('phone') + 1);
  });

  it('ignores background talk that does not answer the question', async () => {
    speech.listen
      .mockResolvedValueOnce({ transcript: 'my cousin is coming for dinner tonight', alternatives: [], error: null })
      .mockResolvedValueOnce({ transcript: 'hail', alternatives: ['hail'], error: null })
      .mockResolvedValue({ transcript: 'yes', alternatives: ['yes'], error: null });
    await mount('damageType');
    expect(await until(() => latest.answers.damageType === 'hail')).toBe(true);
    expect(latest.failures.damageType).toBe(1); // the chatter counted as a failed try, not as an answer
  });

  it('says "no" by voice: asks the same question again', async () => {
    speech.listen
      .mockResolvedValueOnce({ transcript: 'flood', alternatives: ['flood'], error: null })
      .mockResolvedValueOnce({ transcript: 'no', alternatives: ['no'], error: null })
      .mockResolvedValueOnce({ transcript: 'hail', alternatives: ['hail'], error: null })
      .mockResolvedValue({ transcript: 'yes', alternatives: ['yes'], error: null });
    await mount('damageType');
    expect(await until(() => latest.answers.damageType === 'hail')).toBe(true);
    expect(said().filter((t) => t === lang.questions.damageType).length).toBeGreaterThanOrEqual(2);
  });

  it('does not switch to typing when the browser refuses an automatic start', async () => {
    speech.listen.mockResolvedValue({ transcript: '', alternatives: [], error: 'not-allowed' });
    await mount('damageType');
    expect(await until(() => speech.listen.mock.calls.length >= 1)).toBe(true);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 100));
    });
    expect(latest.typedMode.damageType).toBeFalsy();
    expect(container.textContent).not.toContain(lang.ui.errors['not-allowed']);
  });

  it('after two silent tries it waits for a tap instead of looping or forcing typing', async () => {
    speech.listen.mockResolvedValue({ transcript: '', alternatives: [], error: 'no-speech' });
    await mount('damageType');
    expect(await until(() => speech.listen.mock.calls.length >= 2)).toBe(true);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 600));
    });
    expect(speech.listen.mock.calls.length).toBe(2); // stopped by itself
    expect(latest.typedMode.damageType).toBeFalsy();
  });
});
