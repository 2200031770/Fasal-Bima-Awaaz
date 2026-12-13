/**
 * Story-mode extraction: take the farmer's free narration and pull out the report fields it clearly
 * contains. Deterministic and rule-based, built on the same parsers the guided questions use.
 *
 * Hard rules (from the product brief):
 *   - Never invent a value. A field is only filled when words in the transcript support it, and the
 *     supporting words are kept as `evidence`.
 *   - Every extracted field starts as status "heard" (not confirmed). The farmer confirms or changes it.
 *   - Numbers (survey, policy, phone) are only taken when they sit right after a marker word, or, for
 *     a phone number, when they form a valid 10-digit Indian mobile number.
 *   - There is no confidence score here, because rules do not produce a real one. The score field is
 *     left out rather than made up.
 *
 * What it does NOT do: understand arbitrary sentences. A language model can be added server-side later
 * (see server docs); until then, whatever is not found stays "missing" and is asked for.
 */
import {
  DOUBLE_WORDS,
  SLASH_WORDS,
  TRIPLE_WORDS,
  convertNativeNumerals,
  normalize,
  parseCrop,
  parseDamage,
  parsePlot,
  parsePolicy,
  parsePhone,
  parseWhen,
  toDigits,
} from './parse.js';
import { RULES } from '../config/rules.js';

// ---- Marker words, in each language's own script plus common Latin spellings ----
const MARKERS = {
  plot: ['survey', 'sy', 'plot', 'khasra', 'gat', 'సర్వే', 'सर्वे', 'सर्वेक्षण', 'खसरा', 'गट', 'சர்வே', 'ಸರ್ವೆ', 'দাগ', 'સર્વે', 'સરવે', 'സർവേ', 'ਖਸਰਾ'],
  policy: ['policy', 'application', 'enrolment', 'enrollment', 'పాలసీ', 'దరఖాస్తు', 'पॉलिसी', 'आवेदन', 'अर्ज', 'पॉलिसि', 'பாலிசி', 'விண்ணப்ப', 'விண்ணப்பம்', 'ಪಾಲಿಸಿ', 'ಅರ್ಜಿ', 'পলিসি', 'আবেদন', 'પોલિસી', 'અરજી', 'പോളിസി', 'അപേക്ഷ', 'ਪਾਲਿਸੀ', 'ਅਰਜ਼ੀ'],
  village: ['village', 'గ్రామం', 'గ్రామంలో', 'ఊరు', 'ఊరిలో', 'गांव', 'गाव', 'गावात', 'கிராமம்', 'ஊர்', 'ಗ್ರಾಮ', 'ಹಳ್ಳಿ', 'ಊರು', 'গ্রাম', 'গ্রামে', 'ગામ', 'ગામમાં', 'ഗ്രാമം', 'ഗ്രാമത്തിൽ', 'ਪਿੰਡ'],
  name: ['name'],
};

const AREA_UNITS = {
  acre: ['acre', 'acres', 'ఎకరం', 'ఎకరాలు', 'ఎకరా', 'ఎకరాల', 'एकड़', 'एकड', 'एकर', 'ஏக்கர்', 'ஏக்கரில்', 'ಎಕರೆ', 'ಎಕರೆಯ', 'একর', 'એકર', 'ഏക്കർ', 'ഏക്കറിൽ', 'ਏਕੜ'],
  hectare: ['hectare', 'hectares', 'హెక్టారు', 'హెక్టార్లు', 'हेक्टेयर', 'हेक्टर', 'ஹெக்டேர்', 'ಹೆಕ್ಟೇರ್', 'হেক্টর', 'હેક્ટર', 'ഹെക്ടർ', 'ਹੈਕਟੇਅਰ'],
  bigha: ['bigha', 'बीघा', 'বিঘা', 'વીઘા', 'ਬੀਘਾ'],
  guntha: ['guntha', 'gunta', 'గుంట', 'గుంటలు', 'गुंठा', 'गुंठे'],
};
const HALF_WORDS = ['half', 'అర', 'అరెకరం', 'आधा', 'आधे', 'अर्धा', 'अर्ध', 'அரை', 'ಅರ್ಧ', 'অর্ধেক', 'আধা', 'અડધો', 'અડધા', 'അര', 'ਅੱਧਾ', 'ਅੱਧੇ'];
const EN_NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
// Words that follow a marker but are not a place name, so they are never taken as a village.
const NOT_A_PLACE = new Set(['is', 'in', 'at', 'my', 'the', 'a', 'an', 'of', 'near', 'from', 'and', 'name', 'called', 'named', 'this', 'that', 'was', 'has', 'have', 'i', 'we', 'our']);

const nfc = (arr) => arr.map((w) => normalize(w)).filter(Boolean);
const MARKER_SETS = Object.fromEntries(Object.entries(MARKERS).map(([k, v]) => [k, new Set(nfc(v))]));

/** Lowercase, NFC, native digits to ASCII, keep "/" and "." as their own tokens. */
function tokenize(text) {
  const s = convertNativeNumerals(String(text ?? '').normalize('NFC')).toLowerCase();
  return s
    .replace(/(\d)\s*\.\s*(\d)/g, '$1_DOT_$2') // protect decimals like 1.5
    .replace(/\//g, ' / ')
    .replace(/[^\p{L}\p{N}\p{M}\s/_]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => t.replace('_DOT_', '.'));
}

const isDigitish = (tok, lang) => {
  if (/^\d+$/.test(tok)) return true;
  if (tok === '/' || SLASH_WORDS.has(tok) || DOUBLE_WORDS.has(tok) || TRIPLE_WORDS.has(tok)) return tok === '/' || SLASH_WORDS.has(tok) || DOUBLE_WORDS.has(tok) || TRIPLE_WORDS.has(tok);
  if (/\d/.test(tok)) return false; // mixed letters and digits are not a spoken number
  const d = toDigits(tok, lang);
  return d.length === 1; // exactly one digit word: "nine", "ఎనిమిది", "आठ"
};

/** The run of number-like tokens that starts at or after `from`, within `lookahead` tokens. */
function numberRunAfter(tokens, from, lang, lookahead = 6) {
  let i = from;
  const limit = Math.min(tokens.length, from + lookahead);
  while (i < limit && !isDigitish(tokens[i], lang)) i += 1;
  if (i >= limit) return null;
  let j = i;
  while (j < tokens.length && isDigitish(tokens[j], lang)) j += 1;
  return { start: i, end: j, text: tokens.slice(i, j).join(' ') };
}

/** Every number-like run in the transcript, for finding a phone number. */
function allNumberRuns(tokens, lang) {
  const runs = [];
  let i = 0;
  while (i < tokens.length) {
    if (isDigitish(tokens[i], lang)) {
      let j = i;
      while (j < tokens.length && isDigitish(tokens[j], lang)) j += 1;
      runs.push({ start: i, end: j, text: tokens.slice(i, j).join(' ') });
      i = j;
    } else i += 1;
  }
  return runs;
}

const field = (value, display, evidence) => ({
  value,
  displayValue: display ?? String(value),
  evidence,
  source: 'voice',
  status: 'heard', // heard | confirmed | missing   (confirmed only after the farmer says so)
});

function evidenceAround(tokens, start, end, pad = 3) {
  return tokens.slice(Math.max(0, start - pad), Math.min(tokens.length, end + pad)).join(' ');
}

function extractMarkedNumber(tokens, lang, markerSet, parser, usedRuns) {
  for (let i = 0; i < tokens.length; i += 1) {
    if (!markerSet.has(tokens[i])) continue;
    const run = numberRunAfter(tokens, i + 1, lang);
    if (!run) continue;
    const value = parser(run.text, lang);
    if (!value) continue;
    usedRuns.add(run.start);
    return field(value, value, evidenceAround(tokens, i, run.end, 0));
  }
  return null;
}

function extractArea(tokens, lang) {
  const unitOf = (tok) => {
    for (const [unit, words] of Object.entries(AREA_UNITS)) {
      for (const w of words) {
        const n = normalize(w);
        if (tok === n || (n.length >= 3 && tok.startsWith(n) && tok.length - n.length <= 3)) return unit;
      }
    }
    return null;
  };
  const half = new Set(nfc(HALF_WORDS));
  for (let i = 0; i < tokens.length; i += 1) {
    const unit = unitOf(tokens[i]);
    if (!unit) continue;
    // The quantity sits just before the unit ("2 acres", "half an acre") or, in some languages, just after the count word.
    for (let back = 1; back <= 3 && i - back >= 0; back += 1) {
      const t = tokens[i - back];
      let qty = null;
      if (/^\d+(\.\d+)?$/.test(t)) qty = Number(t);
      else if (EN_NUMBER_WORDS[t]) qty = EN_NUMBER_WORDS[t];
      else if (half.has(t)) qty = 0.5;
      else if (toDigits(t, lang).length === 1 && !/\d/.test(t)) qty = Number(toDigits(t, lang));
      if (qty !== null) {
        // "one and a half acres": a half just before the unit adds 0.5 to a whole number before it.
        let total = qty;
        const before = tokens[i - back - 1];
        if (qty === 0.5 && before && (/^\d+$/.test(before) || EN_NUMBER_WORDS[before])) total = (EN_NUMBER_WORDS[before] ?? Number(before)) + 0.5;
        const label = `${total} ${unit}`;
        return field({ amount: total, unit }, label, tokens.slice(Math.max(0, i - back - 1), i + 1).join(' '));
      }
    }
  }
  return null;
}

function extractVillage(tokens) {
  // Only with an explicit marker word. Order differs by language, so look on both sides and take the
  // nearest word that could be a name. The farmer always confirms it, because this is the weakest rule.
  for (let i = 0; i < tokens.length; i += 1) {
    if (!MARKER_SETS.village.has(tokens[i])) continue;
    const after = tokens[i + 1];
    const before = tokens[i - 1];
    const ok = (t) => t && !NOT_A_PLACE.has(t) && !/\d/.test(t) && !MARKER_SETS.village.has(t) && t.length >= 3;
    const pick = ok(after) ? after : ok(before) ? before : null;
    if (pick) {
      const pretty = pick.charAt(0).toUpperCase() + pick.slice(1);
      return field(pretty, pretty, tokens.slice(Math.max(0, i - 1), i + 3).join(' '));
    }
  }
  return null;
}

// "my name is X" in each language: the phrase that comes right before the name.
const NAME_PHRASES = [
  'my name is', 'i am', 'this is', 'నా పేరు', 'మా పేరు', 'मेरा नाम', 'मैं', 'माझे नाव', 'माझं नाव', 'मी',
  'என் பெயர்', 'என்னுடைய பெயர்', 'ನನ್ನ ಹೆಸರು', 'আমার নাম', 'મારું નામ', 'મારુ નામ', 'എന്റെ പേര്', 'ਮੇਰਾ ਨਾਮ', 'ਮੇਰਾ ਨਾਂ',
].map((p) => normalize(p).split(' '));
const NOT_A_NAME = new Set([...NOT_A_PLACE, 'farmer', 'a', 'from', 'growing', 'cultivating', 'farming', 'having', 'insured']);

function extractName(tokens) {
  for (const phrase of NAME_PHRASES) {
    for (let i = 0; i + phrase.length < tokens.length; i += 1) {
      if (phrase.every((w, j) => tokens[i + j] === w)) {
        const cand = tokens[i + phrase.length];
        // "i am" / "मैं" / "मी" are common words: accept only a plain word that is not a known non-name.
        if (cand && !NOT_A_NAME.has(cand) && !/\d/.test(cand) && cand.length >= 2) {
          const pretty = cand.charAt(0).toUpperCase() + cand.slice(1);
          return field(pretty, pretty, tokens.slice(i, i + phrase.length + 2).join(' '));
        }
      }
    }
  }
  return null;
}

/** Say whether the farmer said they are (not) insured. Never claims the policy is valid. */
function extractInsured(tokens) {
  const text = ` ${tokens.join(' ')} `;
  if (/ (no|not) (crop )?insur(ed|ance)/.test(text) || /(don t|do not|dont) have (crop )?insurance/.test(text)) return field(false, 'Not insured', 'said no insurance');
  return null;
}

/**
 * Extract from the full narration.
 * @returns {{ fields: Record<string, object>, transcript: string }}
 */
export function extractFromStory(transcript, lang) {
  const text = String(transcript ?? '').trim();
  const fields = {};
  if (!text) return { fields, transcript: '' };
  const tokens = tokenize(text);
  const used = new Set();

  const damage = parseDamage(text, lang);
  if (damage) fields.damageType = field(damage, lang?.ui?.summary?.damageLabels?.[damage] || damage, text.slice(0, 80));

  const when = parseWhen(text, lang);
  if (when) fields.when = field(when, null, text.slice(0, 80));

  // Only a RECOGNISED crop is taken from a story (known crops come back as capitalised English names).
  // parseCrop also returns unknown short text as-is, which is right when a crop was asked directly
  // but would be a guess inside a story, so an unknown crop is left to be asked.
  const crop = parseCrop(text, lang);
  if (crop && /^[A-Z]/.test(crop)) fields.crop = field(crop, crop, text.slice(0, 80));

  const plot = extractMarkedNumber(tokens, lang, MARKER_SETS.plot, (t, l) => parsePlot(t, l), used);
  if (plot) fields.plot = plot;
  const policy = extractMarkedNumber(tokens, lang, MARKER_SETS.policy, (t, l) => parsePolicy(t, l), used);
  if (policy) fields.policy = policy;

  // Phone: a valid 10-digit mobile number in a number run that was not claimed by survey or policy.
  for (const run of allNumberRuns(tokens, lang)) {
    if (used.has(run.start)) continue;
    const p = parsePhone(run.text, lang);
    if (p.valid) {
      fields.phone = field(p.value, p.value, run.text);
      break;
    }
  }

  const area = extractArea(tokens, lang);
  if (area) fields.area = area;
  const village = extractVillage(tokens);
  if (village) fields.village = village;
  const insured = extractInsured(tokens);
  if (insured) fields.insured = insured;
  const name = extractName(tokens);
  if (name) fields.name = name;

  return { fields, transcript: text };
}

/**
 * Which fields still need asking. Driven by RULES.reportFields so the list can change without code edits.
 * `answers` holds values already confirmed or heard; `skipped` are fields the farmer chose not to answer
 * (those are not asked again, they stay on the missing list for the summary).
 */
export function missingFields(answers, { skipped = [], insured = null } = {}) {
  const out = [];
  for (const f of RULES.reportFields) {
    if (f.when === 'insured' && insured === false) continue; // not insured: policy number does not apply
    const v = answers?.[f.key];
    const has = v !== null && v !== undefined && v !== '';
    if (!has && !skipped.includes(f.key)) out.push(f.key);
  }
  return out;
}

/** Fields extracted from the story, in the order they should be read back for confirmation. */
export const CONFIRM_ORDER = ['damageType', 'when', 'crop', 'area', 'plot', 'village', 'policy', 'phone'];

/** Area answer to a direct question ("one acre", "half an acre", "2.5 hectares"). A bare number is NOT assumed to be acres. */
export function parseArea(text, lang) {
  const f = extractArea(tokenize(text), lang);
  return f ? { value: f.value, displayValue: f.displayValue } : null;
}

/** Village answer to a direct question: a short name, no digits. Anything longer is background talk. */
export function parseVillage(text, lang) {
  let t = String(text ?? '').normalize('NFC').trim();
  // Drop a leading marker such as "village" so "village Rampur" gives "Rampur".
  const words = t.split(/\s+/).filter((w) => !MARKER_SETS.village.has(normalize(w)));
  t = words.join(' ').trim();
  if (!t || /\d/.test(t) || words.length > 4) return null;
  const pretty = t.charAt(0).toUpperCase() + t.slice(1);
  return { value: pretty, displayValue: pretty };
}

export const formatArea = (a) => (a && typeof a === 'object' && a.amount !== undefined ? `${a.amount} ${a.unit}` : a ? String(a) : '');
