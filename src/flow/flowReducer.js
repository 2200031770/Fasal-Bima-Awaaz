/**
 * Pure state machine for the 8-question PMFBY preparation flow.
 */

export const QUESTION_ORDER = [
  'damageType',
  'when',
  'crop',
  'plot',
  'policy',
  'phone',
  'bankName',
  'bankLast4',
];

export function createInitialState(initialLanguage = 'en') {
  return {
    step: 'language',
    languageCode: initialLanguage,
    questionIndex: 0,
    answers: {
      damageType: null,
      when: null,
      eventTime: null,
      crop: null,
      plot: null,
      policy: null,
      phone: null,
      bankName: null,
      bankLast4: null,
    },
    missing: [],
    pending: null,
    failures: {},
    rejects: {},
    typedMode: {},
    paused: false,
    farmerName: '',
    stateName: '',
    isDemo: false,
  };
}

export function currentQuestionKey(state) {
  return QUESTION_ORDER[state.questionIndex] || null;
}

function advanceState(state, nextAnswers, nextMissing) {
  const nextIndex = state.questionIndex + 1;
  const done = nextIndex >= QUESTION_ORDER.length;
  return {
    ...state,
    step: done ? 'summary' : 'question',
    questionIndex: done ? QUESTION_ORDER.length - 1 : nextIndex,
    answers: nextAnswers,
    missing: nextMissing,
    pending: null,
  };
}

export function flowReducer(state, action) {
  switch (action.type) {
    case 'SELECT_LANGUAGE': {
      return {
        ...state,
        languageCode: action.languageCode,
        step: action.keepStep ? state.step : 'start',
        questionIndex: action.keepStep ? state.questionIndex : 0,
        pending: null,
        paused: false,
      };
    }

    case 'START_SESSION': {
      return {
        ...state,
        step: 'question',
        questionIndex: 0,
        pending: null,
        paused: false,
      };
    }

    case 'SET_PAUSED': {
      return {
        ...state,
        paused: Boolean(action.paused),
      };
    }

    case 'REJECT_ANSWER': {
      const key = action.key || currentQuestionKey(state);
      if (!key) return state;
      const count = (state.rejects[key] || 0) + 1;
      return {
        ...state,
        pending: null,
        rejects: {
          ...state.rejects,
          [key]: count,
        },
        typedMode: {
          ...state.typedMode,
          [key]: count >= 2 ? true : Boolean(state.typedMode[key]),
        },
      };
    }

    case 'ANSWER': {
      return {
        ...state,
        pending: {
          raw: action.raw ?? '',
          value: action.value,
          displayValue: action.displayValue ?? String(action.value ?? ''),
          eventTime: action.eventTime ?? null,
          lowConfidence: Boolean(action.lowConfidence),
          truncated: Boolean(action.truncated),
        },
      };
    }

    case 'CONFIRM': {
      const key = currentQuestionKey(state);
      if (!key || !state.pending) return state;

      const nextAnswers = {
        ...state.answers,
        [key]: state.pending.value,
      };
      if (key === 'when' && state.pending.eventTime) {
        nextAnswers.eventTime = state.pending.eventTime;
      }

      const nextMissing = state.missing.filter((m) => m !== key);
      return advanceState(state, nextAnswers, nextMissing);
    }

    case 'REJECT': {
      return {
        ...state,
        pending: null,
      };
    }

    case 'SKIP': {
      const key = currentQuestionKey(state);
      if (!key) return state;

      const nextAnswers = {
        ...state.answers,
        [key]: null,
      };
      if (key === 'when') {
        nextAnswers.eventTime = null;
      }
      const nextMissing = state.missing.includes(key)
        ? state.missing
        : [...state.missing, key];

      return advanceState(state, nextAnswers, nextMissing);
    }

    case 'BACK': {
      if (state.step === 'summary') {
        return {
          ...state,
          step: 'question',
          questionIndex: QUESTION_ORDER.length - 1,
          pending: null,
        };
      }
      if (state.step === 'question') {
        if (state.questionIndex === 0) {
          return {
            ...state,
            step: 'language',
            pending: null,
          };
        }
        return {
          ...state,
          questionIndex: state.questionIndex - 1,
          pending: null,
        };
      }
      return state;
    }

    case 'FAIL_ATTEMPT': {
      const key = action.key || currentQuestionKey(state);
      if (!key) return state;
      const count = (state.failures[key] || 0) + 1;
      return {
        ...state,
        pending: null,
        failures: {
          ...state.failures,
          [key]: count,
        },
        typedMode: {
          ...state.typedMode,
          [key]: count >= 3 ? true : Boolean(state.typedMode[key]),
        },
      };
    }

    case 'ENABLE_TYPED_MODE': {
      const key = action.key || currentQuestionKey(state);
      if (!key) return state;
      return {
        ...state,
        pending: null,
        typedMode: {
          ...state.typedMode,
          [key]: true,
        },
      };
    }

    case 'DISABLE_TYPED_MODE': {
      const key = action.key || currentQuestionKey(state);
      if (!key) return state;
      return {
        ...state,
        typedMode: {
          ...state.typedMode,
          [key]: false,
        },
      };
    }

    case 'SET_META': {
      return {
        ...state,
        farmerName: action.farmerName ?? state.farmerName,
        stateName: action.stateName ?? state.stateName,
      };
    }

    case 'LOAD_DEMO': {
      const demo = action.report || {};
      return {
        ...createInitialState(demo.language || state.languageCode),
        step: 'summary',
        languageCode: demo.language || state.languageCode,
        answers: {
          damageType: demo.damageType ?? 'hail',
          when: demo.when ?? { dayOffset: 1, hour: 22 },
          eventTime: demo.eventTime ?? null,
          crop: demo.crop ?? 'Paddy',
          plot: demo.plot ?? '142/3',
          policy: demo.policy ?? 'DEMO2026001',
          phone: demo.phone ?? '9000000000',
          bankName: demo.bankName ?? 'State Bank of India',
          bankLast4: demo.bankLast4 ?? '1234',
        },
        missing: Array.isArray(demo.missing) ? demo.missing : [],
        farmerName: demo.name ?? 'Demo Farmer',
        stateName: demo.state ?? '',
        isDemo: true,
      };
    }

    case 'LOAD_REPORT': {
      const rep = action.report || {};
      return {
        ...createInitialState(rep.language || state.languageCode),
        step: 'summary',
        languageCode: rep.language || state.languageCode,
        answers: {
          damageType: rep.damageType ?? null,
          when: rep.when ?? null,
          eventTime: rep.eventTime ?? null,
          crop: rep.crop ?? null,
          plot: rep.plot ?? null,
          policy: rep.policy ?? null,
          phone: rep.phone ?? null,
          bankName: rep.bankName ?? null,
          bankLast4: rep.bankLast4 ?? null,
        },
        missing: Array.isArray(rep.missing) ? rep.missing : [],
        farmerName: rep.name ?? '',
        stateName: rep.state ?? '',
        isDemo: false,
      };
    }

    case 'RESET': {
      return createInitialState(action.languageCode || state.languageCode);
    }

    default:
      return state;
  }
}
