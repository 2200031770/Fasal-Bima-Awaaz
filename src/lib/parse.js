/**
 * Pure text normalization, filler removal, self-correction, and domain parsers.
 * All word-list matching normalizes to NFC, lowercases Latin, and compares whole words
 * (with safe prefix-inflection fallback for longer native damage/crop words).
 */

const ENGLISH_YES = ['yes', 'yeah', 'yep', 'ok', 'okay', 'correct', 'right', 'confirm'];
const ENGLISH_NO = ['no', 'nope', 'wrong', 'incorrect', 'cancel'];

const ENGLISH_CORRECTION_MARKERS = ['no', 'i mean', 'sorry', 'wait'];

const ENGLISH_DIGIT_WORDS = {
  0: ['zero', 'oh', 'naught'],
  1: ['one'],
  2: ['two'],
  3: ['three'],
  4: ['four'],
  5: ['five'],
  6: ['six'],
  7: ['seven'],
  8: ['eight'],
  9: ['nine'],
};

export const DOUBLE_WORDS = new Set([
  'double',
  'डबल',
  'డబుల్',
  'డబల్',
  'டபுள்',
  'ಡಬಲ್',
  'ডাবল',
  'ડબલ',
  'ഡബിൾ',
  'ਡਬਲ',
]);
export const TRIPLE_WORDS = new Set([
  'triple',
  'ट्रिपल',
  'ట్రిపుల్',
  'ట్రిపల్',
  'ட்ரிபிள்',
  'ಟ್ರಿಪಲ್',
  'ট্রিপল',
  'ટ્રિપલ',
  'ട്രിപ്പിൾ',
  'ਟ੍ਰਿਪਲ',
]);
export const SLASH_WORDS = new Set([
  'slash',
  'by',
  'over',
  'स्लैश',
  'बटा',
  'बटे',
  'बट्टा',
  'బై',
  'స్లాష్',
  'బట్టా',
  'ஸ்லாஷ்',
  'பை',
  'ಸ್ಲ್ಯಾಶ್',
  'ಬೈ',
  'স্ল্যাশ',
  'বাই',
  'સ્લેશ',
  'બાય',
  'സ്ലാഷ്',
  'ബൈ',
  'ਸਲੈਸ਼',
  'ਬਟਾ',
]);

const LATIN_FILLER_PATTERNS = [/^u+h+$/i, /^u+m+$/i, /^h+m+$/i, /^a+h+$/i, /^e+r+$/i];

const ENGLISH_DAMAGE = {
  hail: ['hail', 'hailstorm', 'hailstones'],
  flood: ['flood', 'flooding', 'floods', 'waterlogging', 'submerged'],
  landslide: ['landslide', 'landslides', 'landslip', 'mudslide'],
};

const ENGLISH_WHEN = {
  today: ['today', 'tonight'],
  yesterday: ['yesterday'],
  twoDaysAgo: ['two days ago', '2 days ago', 'day before yesterday'],
};

const ENGLISH_TIME_OF_DAY = {
  morning: ['morning'],
  afternoon: ['afternoon'],
  evening: ['evening'],
  night: ['night', 'tonight'],
};

const HOUR_MAP = {
  morning: 8,
  afternoon: 14,
  evening: 18,
  night: 22,
};

const ENGLISH_CROPS = {
  paddy: ['paddy', 'rice'],
  cotton: ['cotton'],
  chilli: ['chilli', 'chili', 'chillies', 'pepper'],
  maize: ['maize', 'corn'],
  groundnut: ['groundnut', 'peanut', 'peanuts'],
  sugarcane: ['sugarcane'],
  turmeric: ['turmeric'],
  redgram: ['redgram', 'red gram', 'pigeonpea', 'pigeon pea', 'toor', 'arhar'],
  blackgram: ['blackgram', 'black gram', 'urad'],
  greengram: ['greengram', 'green gram', 'moong'],
  jowar: ['jowar', 'sorghum'],
  bajra: ['bajra', 'pearl millet'],
  wheat: ['wheat'],
  chickpea: ['chickpea', 'gram', 'chana', 'bengal gram'],
  mustard: ['mustard'],
};

const CROP_DISPLAY = {
  paddy: 'Paddy',
  cotton: 'Cotton',
  chilli: 'Chilli',
  maize: 'Maize',
  groundnut: 'Groundnut',
  sugarcane: 'Sugarcane',
  turmeric: 'Turmeric',
  redgram: 'Redgram',
  blackgram: 'Blackgram',
  greengram: 'Greengram',
  jowar: 'Jowar',
  bajra: 'Bajra',
  wheat: 'Wheat',
  chickpea: 'Chickpea',
  mustard: 'Mustard',
  soybean: 'Soybean',
  onion: 'Onion',
  tomato: 'Tomato',
  potato: 'Potato',
  jute: 'Jute',
  coconut: 'Coconut',
};

const NATIVE_DIGIT_RANGES = [
  [0x0966, 0x096f], // Devanagari (Hindi, Marathi)
  [0x09e6, 0x09ef], // Bengali
  [0x0a66, 0x0a6f], // Gurmukhi (Punjabi)
  [0x0ae6, 0x0aef], // Gujarati
  [0x0be6, 0x0bef], // Tamil
  [0x0c66, 0x0c6f], // Telugu
  [0x0ce6, 0x0cef], // Kannada
  [0x0d66, 0x0d6f], // Malayalam
];

export function convertNativeNumerals(str) {
  let out = '';
  for (const ch of str) {
    const code = ch.codePointAt(0);
    let converted = null;
    for (const [start, end] of NATIVE_DIGIT_RANGES) {
      if (code >= start && code <= end) {
        converted = String(code - start);
        break;
      }
    }
    out += converted !== null ? converted : ch;
  }
  return out;
}

/**
 * Normalize to NFC, lowercase Latin letters, strip punctuation while preserving
 * letters, digits, combining marks, and single spaces.
 */
export function normalize(text) {
  const nfc = String(text ?? '').normalize('NFC').toLowerCase();
  return nfc
    .replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildDigitWordMap(lang) {
  const map = new Map();
  const addGroup = (group) => {
    if (!group) return;
    for (const [digit, words] of Object.entries(group)) {
      if (!Array.isArray(words)) continue;
      for (const word of words) {
        const norm = normalize(word);
        if (norm) map.set(norm, digit);
      }
    }
  };
  addGroup(ENGLISH_DIGIT_WORDS);
  addGroup(lang?.digitWords);
  return map;
}

/**
 * Remove whole-word fillers from lang.fillers plus Latin hesitation patterns,
 * and collapse repeated consecutive non-digit words.
 */
export function removeFillers(text, lang) {
  const norm = normalize(text);
  if (!norm) return '';

  const singleFillers = new Set();
  const multiFillers = [];
  for (const raw of lang?.fillers || []) {
    const f = normalize(raw);
    if (!f) continue;
    if (f.includes(' ')) {
      multiFillers.push(f.split(' '));
    } else {
      singleFillers.add(f);
    }
  }

  const digitMap = buildDigitWordMap(lang);
  const tokens = norm.split(' ');
  const filtered = [];

  for (let i = 0; i < tokens.length; i += 1) {
    let matchedMulti = false;
    for (const phrase of multiFillers) {
      if (i + phrase.length <= tokens.length) {
        let same = true;
        for (let j = 0; j < phrase.length; j += 1) {
          if (tokens[i + j] !== phrase[j]) {
            same = false;
            break;
          }
        }
        if (same) {
          i += phrase.length - 1;
          matchedMulti = true;
          break;
        }
      }
    }
    if (matchedMulti) continue;

    const tok = tokens[i];
    if (singleFillers.has(tok)) continue;
    if (LATIN_FILLER_PATTERNS.some((re) => re.test(tok))) continue;
    filtered.push(tok);
  }

  // Collapse consecutive duplicate non-digit words (preserve repeated digits like "eight eight").
  const collapsed = [];
  for (const tok of filtered) {
    const prev = collapsed[collapsed.length - 1];
    const isDigitish = /^\d+$/.test(convertNativeNumerals(tok)) || digitMap.has(tok);
    if (prev === tok && !isDigitish) continue;
    collapsed.push(tok);
  }

  return collapsed.join(' ').trim();
}

/**
 * If a correction marker appears followed by more words, keep only the words
 * after the LAST such marker. Never apply to yes/no confirmations.
 */
export function applySelfCorrection(text, lang) {
  const norm = normalize(text);
  if (!norm) return '';

  const markers = [...ENGLISH_CORRECTION_MARKERS, ...(lang?.correctionMarkers || [])]
    .map((m) => normalize(m))
    .filter(Boolean);
  const uniqueMarkers = Array.from(new Set(markers)).map((m) => m.split(' '));

  const tokens = norm.split(' ');
  let cutIndex = -1;

  for (let i = 0; i < tokens.length; i += 1) {
    for (const markerTokens of uniqueMarkers) {
      if (i + markerTokens.length < tokens.length) {
        let match = true;
        for (let j = 0; j < markerTokens.length; j += 1) {
          if (tokens[i + j] !== markerTokens[j]) {
            match = false;
            break;
          }
        }
        if (match) {
          const candidateCut = i + markerTokens.length;
          if (candidateCut > cutIndex) {
            cutIndex = candidateCut;
          }
        }
      }
    }
  }

  if (cutIndex > 0 && cutIndex < tokens.length) {
    return tokens.slice(cutIndex).join(' ').trim();
  }
  return norm;
}

function matchWordList(tokens, list, allowInflectedStem = false) {
  const phrases = (list || []).map((w) => normalize(w)).filter(Boolean);
  for (const phrase of phrases) {
    const parts = phrase.split(' ');
    for (let i = 0; i <= tokens.length - parts.length; i += 1) {
      let ok = true;
      for (let j = 0; j < parts.length; j += 1) {
        if (tokens[i + j] !== parts[j]) {
          ok = false;
          break;
        }
      }
      if (ok) return true;
    }
  }

  // Fallback for agglutinative/compound speech transcripts (e.g. "వరిపంట", "వరదలు").
  if (allowInflectedStem) {
    for (const phrase of phrases) {
      if (phrase.includes(' ') || phrase.length < 3) continue;
      for (const tok of tokens) {
        if (tok.startsWith(phrase) && tok.length - phrase.length <= 6) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Convert native numerals (8 Indian scripts), digit words, and double/triple
 * sequences into a string of ASCII digits only.
 */
export function toDigits(text, lang) {
  const norm = normalize(convertNativeNumerals(String(text ?? '').normalize('NFC')));
  if (!norm) return '';

  const digitMap = buildDigitWordMap(lang);
  const tokens = norm.split(' ');
  let out = '';
  let repeat = 1;

  for (const tok of tokens) {
    if (DOUBLE_WORDS.has(tok)) {
      repeat = 2;
      continue;
    }
    if (TRIPLE_WORDS.has(tok)) {
      repeat = 3;
      continue;
    }

    if (/^\d+$/.test(tok)) {
      out += repeat > 1 ? tok.repeat(repeat) : tok;
      repeat = 1;
      continue;
    }

    if (digitMap.has(tok)) {
      const d = digitMap.get(tok);
      out += d.repeat(repeat);
      repeat = 1;
      continue;
    }

    // Extract embedded digits in alphanumeric tokens like "ab12".
    const embedded = tok.replace(/\D+/g, '');
    if (embedded) {
      out += repeat > 1 ? embedded.repeat(repeat) : embedded;
    }
    repeat = 1;
  }

  return out.replace(/\D+/g, '');
}

/**
 * Parse yes/no confirmation without applying self-correction.
 */
export function parseYesNo(text, lang) {
  const cleaned = removeFillers(text, lang);
  if (!cleaned) return null;
  const tokens = cleaned.split(' ');

  const isYes = matchWordList(tokens, [...ENGLISH_YES, ...(lang?.yes || [])]);
  const isNo = matchWordList(tokens, [...ENGLISH_NO, ...(lang?.no || [])]);

  if (isYes && !isNo) return 'yes';
  if (isNo && !isYes) return 'no';
  return null;
}

function cleanInput(text, lang) {
  const noFillers = removeFillers(text, lang);
  if (!noFillers) return '';
  return applySelfCorrection(noFillers, lang);
}

const ENGLISH_OTHER_DAMAGE = ['other', 'others', 'other damage', 'something else', 'anything else', 'different'];

export function parseDamage(text, lang) {
  const cleaned = cleanInput(text, lang);
  if (!cleaned) return null;
  const tokens = cleaned.split(' ');

  for (const type of ['hail', 'flood', 'landslide']) {
    const candidates = [...ENGLISH_DAMAGE[type], ...((lang?.damage && lang.damage[type]) || [])];
    if (matchWordList(tokens, candidates, true)) {
      return type;
    }
  }
  // Relevance gate: unrelated speech (background talk) must NOT become an answer.
  // "other" is accepted only when the farmer clearly says it.
  const otherLabel = lang?.ui?.summary?.damageLabels?.other;
  const otherWords = [
    ...ENGLISH_OTHER_DAMAGE,
    ...((lang?.damage && lang.damage.other) || []),
    ...(otherLabel ? [otherLabel] : []),
  ];
  if (matchWordList(tokens, otherWords)) return 'other';
  return null;
}

export function parseWhen(text, lang) {
  const cleaned = cleanInput(text, lang);
  if (!cleaned) return null;
  const tokens = cleaned.split(' ');

  let dayOffset = null;
  if (matchWordList(tokens, [...ENGLISH_WHEN.twoDaysAgo, ...(lang?.when?.twoDaysAgo || [])])) {
    dayOffset = 2;
  } else if (matchWordList(tokens, [...ENGLISH_WHEN.yesterday, ...(lang?.when?.yesterday || [])])) {
    dayOffset = 1;
  } else if (matchWordList(tokens, [...ENGLISH_WHEN.today, ...(lang?.when?.today || [])])) {
    dayOffset = 0;
  }

  if (dayOffset === null) return null;

  let hour = null;
  for (const period of ['morning', 'afternoon', 'evening', 'night']) {
    const candidates = [...ENGLISH_TIME_OF_DAY[period], ...((lang?.timeOfDay && lang.timeOfDay[period]) || [])];
    if (matchWordList(tokens, candidates)) {
      hour = HOUR_MAP[period];
      break;
    }
  }

  return { dayOffset, hour };
}

export function parseCrop(text, lang) {
  const cleaned = cleanInput(text, lang);
  if (!cleaned) return null;
  const tokens = cleaned.split(' ');

  const allKeys = new Set([
    ...Object.keys(ENGLISH_CROPS),
    ...Object.keys(lang?.crops || {}),
  ]);

  for (const key of allKeys) {
    const candidates = [...(ENGLISH_CROPS[key] || []), ...((lang?.crops && lang.crops[key]) || [])];
    if (matchWordList(tokens, candidates, true)) {
      return CROP_DISPLAY[key] || key.charAt(0).toUpperCase() + key.slice(1);
    }
  }

  // Unknown crop names are accepted only when they look like a crop name (short, no digits),
  // so a long sentence of background talk is not taken as the crop.
  if (tokens.length <= 3 && !/\d/.test(cleaned)) return cleaned;
  return null;
}

export function parsePhone(text, lang) {
  const cleaned = cleanInput(text, lang);
  if (!cleaned) return { value: '', valid: false };

  let digits = toDigits(cleaned, lang);
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  const valid = /^[6-9]\d{9}$/.test(digits);
  return { value: digits, valid };
}

export function parseLast4(text, lang) {
  const cleaned = cleanInput(text, lang);
  if (!cleaned) return { value: '', valid: false, truncated: false };

  const digits = toDigits(cleaned, lang);
  if (digits.length > 4) {
    return { value: digits.slice(-4), valid: true, truncated: true };
  }
  return { value: digits, valid: digits.length === 4, truncated: false };
}

function parseCodeWithSlash(text, lang) {
  const rawNfc = convertNativeNumerals(String(text ?? '').normalize('NFC'));
  // Replace spoken slash words and literal "/" with a uniform token before splitting.
  const prepped = rawNfc.replace(/\//g, ' __SLASH__ ');
  const cleaned = cleanInput(prepped, lang);
  if (!cleaned) return '';

  const tokens = cleaned.split(' ').map((t) => (SLASH_WORDS.has(t) ? '__slash__' : t));
  const rejoined = tokens.join(' ');

  if (rejoined.includes('__slash__')) {
    const parts = rejoined
      .split('__slash__')
      .map((part) => {
        const trimmed = part.trim();
        if (!trimmed) return '';
        const digits = toDigits(trimmed, lang);
        return digits || trimmed.toUpperCase();
      })
      .filter(Boolean);
    return parts.join('/');
  }

  const digits = toDigits(cleaned, lang);
  if (digits) return digits;
  return cleaned.toUpperCase();
}

export function parsePlot(text, lang) {
  return parseCodeWithSlash(text, lang);
}

export function parsePolicy(text, lang) {
  return parseCodeWithSlash(text, lang);
}
