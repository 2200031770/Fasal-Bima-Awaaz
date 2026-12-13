import { describe, it, expect } from 'vitest';
import {
  normalize,
  removeFillers,
  applySelfCorrection,
  toDigits,
  parseYesNo,
  parseDamage,
  parseWhen,
  parseCrop,
  parsePhone,
  parseLast4,
  parsePlot,
  parsePolicy,
} from '../src/lib/parse.js';

const teFixture = {
  code: 'te',
  yes: ['అవును', 'సరే', 'avunu', 'sare'],
  no: ['కాదు', 'లేదు', 'kaadu', 'ledu'],
  fillers: ['అంటే', 'ఉమ్', 'హ్మ్', 'ante', 'um', 'uh', 'hmm'],
  correctionMarkers: ['కాదు', 'kaadu'],
  digitWords: {
    0: ['సున్నా', 'sunna'],
    1: ['ఒకటి', 'okati'],
    2: ['రెండు', 'rendu'],
    3: ['మూడు', 'moodu'],
    4: ['నాలుగు', 'naalugu'],
    5: ['ఐదు', 'aidu'],
    6: ['ఆరు', 'aaru'],
    7: ['ఏడు', 'edu'],
    8: ['ఎనిమిది', 'enimidi'],
    9: ['తొమ్మిది', 'tommidi'],
  },
  when: {
    today: ['ఈ రోజు', 'ఇవాళ', 'ee roju', 'ivala'],
    yesterday: ['నిన్న', 'ninna'],
    twoDaysAgo: ['రెండు రోజుల క్రితం', 'మొన్న', 'monna'],
  },
  timeOfDay: {
    morning: ['ఉదయం', 'udayam'],
    afternoon: ['మధ్యాహ్నం', 'madhyahnam'],
    evening: ['సాయంత్రం', 'sayantram'],
    night: ['రాత్రి', 'raatri', 'ratri'],
  },
  damage: {
    hail: ['వడగళ్ళు', 'వడగళ్ల', 'vadagallu'],
    flood: ['వరద', 'varada'],
    landslide: ['కొండచరియలు'],
  },
  crops: {
    paddy: ['వరి', 'vari'],
    cotton: ['పత్తి', 'patti'],
    chilli: ['మిరప', 'mirapa'],
  },
};

const hiFixture = {
  code: 'hi',
  yes: ['हाँ', 'जी', 'haan', 'ji'],
  no: ['नहीं', 'nahi', 'nahin'],
  fillers: ['मतलब', 'अरे', 'matlab', 'arre', 'um', 'uh', 'hmm'],
  correctionMarkers: ['नहीं', 'nahi'],
  digitWords: {
    0: ['शून्य', 'shunya'],
    1: ['एक', 'ek'],
    2: ['दो', 'do'],
    3: ['तीन', 'teen'],
    4: ['चार', 'chaar', 'char'],
    5: ['पाँच', 'paanch', 'panch'],
    6: ['छह', 'chhe'],
    7: ['सात', 'saat'],
    8: ['आठ', 'aath'],
    9: ['नौ', 'nau'],
  },
  when: {
    today: ['आज', 'aaj'],
    yesterday: ['कल', 'kal'],
    twoDaysAgo: ['परसों', 'parson'],
  },
  timeOfDay: {
    morning: ['सुबह', 'subah'],
    afternoon: ['दोपहर', 'dopahar'],
    evening: ['शाम', 'shaam'],
    night: ['रात', 'raat'],
  },
  damage: {
    hail: ['ओले', 'ओला', 'ole', 'ola'],
    flood: ['बाढ़', 'baadh'],
    landslide: ['भूस्खलन', 'bhuskhalan'],
  },
  crops: {
    paddy: ['धान', 'dhaan'],
    wheat: ['गेहूं', 'gehun'],
  },
};

describe('normalize', () => {
  it('preserves NFC combining marks and strips punctuation', () => {
    expect(normalize('Hello, WORLD!!')).toBe('hello world');
    expect(normalize('వడగళ్ళు, వరద!')).toBe('వడగళ్ళు వరద'.normalize('NFC'));
    expect(normalize('बाढ़।')).toBe('बाढ़'.normalize('NFC'));
  });
});

describe('removeFillers', () => {
  it('removes Latin and native fillers and collapses repeated non-digit words', () => {
    expect(removeFillers('um... uhhh... ninna ninna raatri', teFixture)).toBe('ninna raatri');
    expect(removeFillers('అంటే నిన్న రాత్రి', teFixture)).toBe('నిన్న రాత్రి');
    expect(removeFillers('मतलब कल कल रात', hiFixture)).toBe('कल रात');
  });

  it('preserves consecutive repeated digit words', () => {
    expect(removeFillers('nine eight eight five five', teFixture)).toBe('nine eight eight five five');
  });
});

describe('applySelfCorrection', () => {
  it('keeps words after the LAST correction marker', () => {
    expect(applySelfCorrection('yesterday, no, two days ago', teFixture)).toBe('two days ago');
    expect(applySelfCorrection('today no yesterday no two days ago', teFixture)).toBe('two days ago');
    expect(applySelfCorrection('आज नहीं कल', hiFixture)).toBe('कल');
    expect(applySelfCorrection('ఈ రోజు కాదు నిన్న', teFixture)).toBe('నిన్న');
  });

  it('ignores trailing marker with no words after it', () => {
    expect(applySelfCorrection('yesterday no', teFixture)).toBe('yesterday no');
  });
});

describe('toDigits', () => {
  it('converts Devanagari, Telugu, and other Indian script numerals', () => {
    expect(toDigits('९८७६५४३२१०', hiFixture)).toBe('9876543210');
    expect(toDigits('౧౪౨/౩', teFixture)).toBe('1423');
    expect(toDigits('১২৩৪', hiFixture)).toBe('1234'); // Bengali
    expect(toDigits('૧૨૩૪', hiFixture)).toBe('1234'); // Gujarati
    expect(toDigits('೧೨೩೪', hiFixture)).toBe('1234'); // Kannada
    expect(toDigits('൧൨൩൪', hiFixture)).toBe('1234'); // Malayalam
    expect(toDigits('੧੨੩੪', hiFixture)).toBe('1234'); // Gurmukhi
  });

  it('converts English and native digit words plus double/triple', () => {
    expect(toDigits('nine double five triple two zero', teFixture)).toBe('9552220');
    expect(toDigits('एक चार दो तीन', hiFixture)).toBe('1423');
    expect(toDigits('ఒకటి నాలుగు రెండు', teFixture)).toBe('142');
  });
});

describe('parsePlot and parsePolicy', () => {
  it('handles slash in spoken and typed numbers', () => {
    expect(parsePlot('one four two slash three', teFixture)).toBe('142/3');
    expect(parsePlot('ek chaar do slash teen', hiFixture)).toBe('142/3');
    expect(parsePlot('142/3', teFixture)).toBe('142/3');
    expect(parsePolicy('PMFBY 2026', teFixture)).toBe('2026');
    expect(parsePolicy('KHATA AB', teFixture)).toBe('KHATA AB');
  });
});

describe('parseYesNo', () => {
  it('parses yes/no across languages without self-correction', () => {
    expect(parseYesNo('yes', teFixture)).toBe('yes');
    expect(parseYesNo('ok', teFixture)).toBe('yes');
    expect(parseYesNo('అవును', teFixture)).toBe('yes');
    expect(parseYesNo('हाँ जी', hiFixture)).toBe('yes');
    expect(parseYesNo('no', teFixture)).toBe('no');
    expect(parseYesNo('కాదు', teFixture)).toBe('no');
    expect(parseYesNo('नहीं', hiFixture)).toBe('no');
    expect(parseYesNo('no yes', teFixture)).toBeNull();
  });
});

describe('parseDamage', () => {
  it('maps hail, flood, landslide, other, and empty', () => {
    expect(parseDamage('వడగళ్ళు పడి పంట పాడైంది', teFixture)).toBe('hail');
    expect(parseDamage('Vadagallu padi panta paadaipoyindi', teFixture)).toBe('hail');
    expect(parseDamage('बाढ़ से नुकसान', hiFixture)).toBe('flood');
    expect(parseDamage('landslide on my hill field', teFixture)).toBe('landslide');
    expect(parseDamage('wild pigs ate crop', teFixture)).toBeNull(); // unrelated speech is rejected
    expect(parseDamage('something else', teFixture)).toBe('other');
    expect(parseDamage('my cousin is coming for dinner tonight', teFixture)).toBeNull();
    expect(parseDamage('um uh', teFixture)).toBeNull();
  });
});

describe('parseWhen', () => {
  it('parses dayOffset and time of day', () => {
    expect(parseWhen('um... ninna... raatri', teFixture)).toEqual({ dayOffset: 1, hour: 22 });
    expect(parseWhen('yesterday, no, two days ago morning', teFixture)).toEqual({ dayOffset: 2, hour: 8 });
    expect(parseWhen('आज दोपहर', hiFixture)).toEqual({ dayOffset: 0, hour: 14 });
    expect(parseWhen('ई రోజు సాయంత్రం'.replace('ई', 'ఈ'), teFixture)).toEqual({ dayOffset: 0, hour: 18 });
    expect(parseWhen('just night', teFixture)).toBeNull();
  });
});

describe('parseCrop', () => {
  it('maps known crops and keeps cleaned unknown crop text', () => {
    expect(parseCrop('వరి పంట', teFixture)).toBe('Paddy');
    expect(parseCrop('धान', hiFixture)).toBe('Paddy');
    expect(parseCrop('um dragonfruit', teFixture)).toBe('dragonfruit');
    expect(parseCrop('my cousin is coming for dinner tonight and then we go', teFixture)).toBeNull();
    expect(parseCrop('crop 42', teFixture)).toBeNull();
    expect(parseCrop('', teFixture)).toBeNull();
  });
});

describe('parsePhone and parseLast4', () => {
  it('validates phone numbers and strips leading 91 or 0 on Indian inputs', () => {
    expect(parsePhone('9876543210', teFixture)).toEqual({ value: '9876543210', valid: true });
    expect(parsePhone('91 9876543210', teFixture)).toEqual({ value: '9876543210', valid: true });
    expect(parsePhone('09876543210', teFixture)).toEqual({ value: '9876543210', valid: true });
    expect(parsePhone('987654321', teFixture)).toEqual({ value: '987654321', valid: false });
    expect(parsePhone('5876543210', teFixture)).toEqual({ value: '5876543210', valid: false });
  });

  it('extracts last 4 digits and flags truncation when longer than 4', () => {
    expect(parseLast4('one two three four', teFixture)).toEqual({
      value: '1234',
      valid: true,
      truncated: false,
    });
    expect(parseLast4('99 1234', teFixture)).toEqual({
      value: '1234',
      valid: true,
      truncated: true,
    });
    expect(parseLast4('123', teFixture)).toEqual({
      value: '123',
      valid: false,
      truncated: false,
    });
  });
});
