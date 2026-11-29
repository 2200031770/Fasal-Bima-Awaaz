import { describe, it, expect } from 'vitest';
import {
  QUESTION_ORDER,
  createInitialState,
  currentQuestionKey,
  flowReducer,
} from '../src/flow/flowReducer.js';

describe('flowReducer', () => {
  it('follows the 8 questions in order with confirm, reject, skip, back, and reset', () => {
    expect(QUESTION_ORDER).toEqual([
      'damageType',
      'when',
      'crop',
      'plot',
      'policy',
      'phone',
      'bankName',
      'bankLast4',
    ]);

    let state = createInitialState('en');
    state = flowReducer(state, { type: 'SELECT_LANGUAGE', languageCode: 'te' });
    expect(state.step).toBe('start');
    state = flowReducer(state, { type: 'START_SESSION' });
    expect(state.step).toBe('question');
    expect(currentQuestionKey(state)).toBe('damageType');

    // Answer & reject -> stays on same question with pending cleared
    state = flowReducer(state, { type: 'ANSWER', value: 'hail', displayValue: 'Hail' });
    expect(state.pending?.value).toBe('hail');
    state = flowReducer(state, { type: 'REJECT' });
    expect(state.pending).toBeNull();
    expect(currentQuestionKey(state)).toBe('damageType');

    // Confirm damageType -> moves to when
    state = flowReducer(state, { type: 'ANSWER', value: 'hail', displayValue: 'Hail' });
    state = flowReducer(state, { type: 'CONFIRM' });
    expect(state.answers.damageType).toBe('hail');
    expect(currentQuestionKey(state)).toBe('when');

    // Back from when -> damageType; back from damageType -> language
    state = flowReducer(state, { type: 'BACK' });
    expect(currentQuestionKey(state)).toBe('damageType');
    state = flowReducer(state, { type: 'BACK' });
    expect(state.step).toBe('language');

    // Walk through all 8 questions (mixing confirm and skip)
    state = flowReducer(state, { type: 'SELECT_LANGUAGE', languageCode: 'hi' });
    state = flowReducer(state, { type: 'START_SESSION' });
    for (let i = 0; i < QUESTION_ORDER.length; i += 1) {
      if (i === 4) {
        state = flowReducer(state, { type: 'SKIP' });
      } else {
        state = flowReducer(state, { type: 'ANSWER', value: `val_${i}` });
        state = flowReducer(state, { type: 'CONFIRM' });
      }
    }
    expect(state.step).toBe('summary');
    expect(state.missing).toEqual(['policy']);

    state = flowReducer(state, { type: 'RESET' });
    expect(state.step).toBe('language');
    expect(state.answers.damageType).toBeNull();
  });

  it('switches to typed mode after 3 failed attempts on a question', () => {
    let state = createInitialState('en');
    state = flowReducer(state, { type: 'SELECT_LANGUAGE', languageCode: 'en' });

    state = flowReducer(state, { type: 'FAIL_ATTEMPT' });
    expect(state.failures.damageType).toBe(1);
    expect(state.typedMode.damageType).toBe(false);

    state = flowReducer(state, { type: 'FAIL_ATTEMPT' });
    expect(state.failures.damageType).toBe(2);
    // Not yet forced to typed mode — farmers get 3 tries
    expect(state.typedMode.damageType).toBe(false);

    state = flowReducer(state, { type: 'FAIL_ATTEMPT' });
    expect(state.failures.damageType).toBe(3);
    expect(state.typedMode.damageType).toBe(true);
  });
});
