/**
 * Pure state machine for the PMFBY preparation flow.
 *
 * Steps:  language -> mode -> story -> understood -> question -> field -> summary     (story way)
 *         language -> mode -> question -> field -> summary                           (step by step way)
 * Older saved reports and the old 8-question order still load: QUESTION_ORDER is unchanged, and
 * a state with no `queue` behaves exactly as before.
 */
import { missingFields } from '../lib/extract.js';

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

/** Questions asked in "step by step" mode. Bank questions are no longer asked (see config/rules.js). */
export const GUIDED_QUEUE = ['damageType', 'when', 'crop', 'area', 'plot', 'village', 'policy', 'phone'];

export function createInitialState(initialLanguage = 'en') {
  return {
    step: 'language',
    languageCode: initialLanguage,
    questionIndex: 0,
    queue: null, // keys to ask, in order. null = the old fixed 8 questions
    mode: null, // 'story' | 'guided'
    afterQuestions: 'summary', // where to go when the queue is done ('field' in the new journey)
    story: { segments: [], transcript: '', edited: false },
    heard: {}, // key -> { displayValue, evidence, status: 'heard' | 'confirmed' }  (story mode only)
    skipped: [],
    insured: null, // true | false | null (unknown)
    field: { location: null, photos: [], atField: null },
    answers: {
      area: null,
      village: null,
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
    typedMode: {},
    farmerName: '',
    stateName: '',
    isDemo: false,
  };
}

export function questionList(state) {
  return state.queue || QUESTION_ORDER;
}

export function currentQuestionKey(state) {
  return questionList(state)[state.questionIndex] || null;
}

function advanceState(state, nextAnswers, nextMissing, extra = {}) {
  const list = questionList(state);
  const nextIndex = state.questionIndex + 1;
  const done = nextIndex >= list.length;
  return {
    ...state,
    ...extra,
    step: done ? state.afterQuestions || 'summary' : 'question',
    questionIndex: done ? Math.max(0, list.length - 1) : nextIndex,
    answers: nextAnswers,
    missing: nextMissing,
    pending: null,
  };
}

function continueAfterStory(state) {
  // Ask ONLY what is still missing. Nothing already given or confirmed is asked again.
  const queue = missingFields(state.answers, { skipped: state.skipped, insured: state.insured });
  return {
    ...state,
    queue,
    questionIndex: 0,
    pending: null,
    step: queue.length ? 'question' : state.afterQuestions || 'summary',
  };
}

export function flowReducer(state, action) {
  switch (action.type) {
    case 'SELECT_LANGUAGE': {
      return {
        ...state,
        languageCode: action.languageCode,
        step: action.keepStep ? state.step : action.nextStep || 'question',
        questionIndex: action.keepStep ? state.questionIndex : 0,
        pending: null,
      };
    }

    case 'SELECT_MODE': {
      if (action.mode === 'story') {
        return { ...state, mode: 'story', step: 'story', queue: null, afterQuestions: 'field', questionIndex: 0, pending: null };
      }
      return { ...state, mode: 'guided', step: 'question', queue: GUIDED_QUEUE, afterQuestions: 'field', questionIndex: 0, pending: null };
    }

    case 'STORY_SEGMENTS': {
      // The farmer's narration so far (every segment, in order). Editing the text marks it edited.
      return { ...state, story: { segments: action.segments, transcript: action.transcript, edited: Boolean(action.edited) } };
    }

    case 'STORY_EXTRACTED': {
      // Merge what the story contained. Never overwrite something the farmer already confirmed.
      const answers = { ...state.answers };
      const heard = { ...state.heard };
      let { farmerName, insured } = state;
      let eventTime = answers.eventTime;
      for (const [key, f] of Object.entries(action.fields || {})) {
        if (key === 'name') {
          if (!farmerName) farmerName = f.value;
          continue;
        }
        if (key === 'insured') {
          insured = f.value;
          continue;
        }
        if (answers[key] !== null && answers[key] !== undefined && heard[key]?.status === 'confirmed') continue;
        answers[key] = f.value;
        heard[key] = { displayValue: f.displayValue, evidence: f.evidence, status: 'heard' };
        if (key === 'when' && action.eventTime) eventTime = action.eventTime;
      }
      answers.eventTime = eventTime;
      const next = {
        ...state,
        answers,
        heard,
        farmerName,
        insured,
        story: { ...state.story, transcript: action.transcript ?? state.story.transcript },
      };
      // Something was heard: show it for confirmation first. Nothing heard: go straight to asking.
      return Object.keys(heard).length ? { ...next, step: 'understood' } : continueAfterStory(next);
    }

    case 'HEARD_CONFIRM': {
      const h = state.heard[action.key];
      if (!h) return state;
      return { ...state, heard: { ...state.heard, [action.key]: { ...h, status: 'confirmed' } } };
    }

    case 'HEARD_CHANGE': {
      // The farmer says this was understood wrongly: forget it, so it is asked again.
      const heard = { ...state.heard };
      delete heard[action.key];
      const answers = { ...state.answers, [action.key]: null };
      if (action.key === 'when') answers.eventTime = null;
      return { ...state, heard, answers };
    }

    case 'STORY_CONTINUE': {
      return continueAfterStory(state);
    }

    case 'EDIT_ALL': {
      // "No, I want to change something": ask everything again, with the current values still stored, then return to the summary.
      return { ...state, queue: GUIDED_QUEUE, afterQuestions: 'summary', step: 'question', questionIndex: 0, pending: null };
    }

    case 'CLIP_TRANSCRIBED': {
      // A recording saved while offline now has a real transcript. Add it to the story and let the farmer review it.
      const segments = (state.story.segments || []).map((g) => (g.clipId === action.clipId ? { ...g, status: 'done', text: action.text, engine: action.engine, model: action.model } : g));
      const matched = segments.some((g) => g.clipId === action.clipId);
      if (!matched || !action.text) return state;
      const transcript = [state.story.transcript, action.text].filter(Boolean).join(' ');
      return { ...state, story: { ...state.story, segments, transcript, reviewReady: true } };
    }

    case 'REVIEW_STORY': {
      return { ...state, step: 'story', story: { ...state.story, reviewReady: false } };
    }

    case 'BACK_TO_MODE': {
      return { ...state, step: 'mode' };
    }

    case 'SET_INSURED': {
      return { ...state, insured: action.value };
    }

    case 'SET_FIELD': {
      return { ...state, field: { ...state.field, ...action.patch } };
    }

    case 'FIELD_DONE': {
      return { ...state, step: 'summary' };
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
      const heard = state.heard && state.heard[key] ? { ...state.heard, [key]: { ...state.heard[key], status: 'confirmed' } } : state.heard;
      return advanceState(state, nextAnswers, nextMissing, { heard });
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

      return advanceState(state, nextAnswers, nextMissing, { skipped: state.skipped.includes(key) ? state.skipped : [...state.skipped, key] });
    }

    case 'BACK': {
      if (state.step === 'summary' || state.step === 'field') {
        return {
          ...state,
          step: state.step === 'summary' && state.afterQuestions === 'field' ? 'field' : 'question',
          questionIndex: Math.max(0, questionList(state).length - 1),
          pending: null,
        };
      }
      if (state.step === 'question') {
        if (state.questionIndex === 0) {
          return {
            ...state,
            step: state.mode === 'story' ? 'understood' : state.mode ? 'mode' : 'language',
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
          area: rep.area ?? null,
          village: rep.village ?? null,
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
