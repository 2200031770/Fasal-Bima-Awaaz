import {
  applySelfCorrection,
  parseCrop,
  parseDamage,
  parseLast4,
  parsePhone,
  parsePlot,
  parsePolicy,
  parseWhen,
  removeFillers,
  toDigits,
} from './parse.js';

/**
 * Relevance gate for conversation mode.
 * Ensures off-topic background speech is rejected instead of accepted.
 */
export function checkRelevance(qKey, rawText, lang) {
  const cleaned = applySelfCorrection(removeFillers(rawText, lang), lang);
  if (!cleaned) {
    return { relevant: false, reason: 'empty' };
  }

  const tokens = cleaned.split(' ').filter(Boolean);

  if (qKey === 'damageType') {
    const val = parseDamage(cleaned, lang);
    if (!val) return { relevant: false, reason: 'no-damage-match' };
    return { relevant: true, exactMatch: true, value: val };
  }

  if (qKey === 'when') {
    const parsed = parseWhen(cleaned, lang);
    if (!parsed) return { relevant: false, reason: 'no-day-match' };
    return { relevant: true, exactMatch: true, value: parsed };
  }

  if (qKey === 'crop') {
    const val = parseCrop(cleaned, lang);
    if (!val) return { relevant: false, reason: 'empty' };
    // Check if it matched a known crop in config/English list
    const knownDisplay = new Set([
      'Paddy', 'Cotton', 'Chilli', 'Maize', 'Groundnut', 'Sugarcane', 'Turmeric',
      'Redgram', 'Blackgram', 'Greengram', 'Jowar', 'Bajra', 'Wheat', 'Chickpea',
      'Mustard', 'Soybean', 'Onion', 'Tomato', 'Potato', 'Jute', 'Coconut',
    ]);
    const isKnown = knownDisplay.has(val);
    if (isKnown) {
      return { relevant: true, exactMatch: true, value: val };
    }
    const hasDigits = /\d/.test(toDigits(cleaned, lang));
    if (tokens.length <= 3 && !hasDigits) {
      return { relevant: true, exactMatch: false, needsCropConfirm: true, value: val };
    }
    return { relevant: false, reason: 'crop-too-long-or-digits' };
  }

  if (qKey === 'plot' || qKey === 'policy' || qKey === 'phone' || qKey === 'bankLast4') {
    const digits = toDigits(cleaned, lang);
    if (!digits) {
      return { relevant: false, reason: 'no-digits' };
    }
    // Count non-digit tokens (excluding single-letter plot/policy suffixes)
    const nonDigitWords = tokens.filter((t) => !/\d/.test(t) && !toDigits(t, lang));
    if (nonDigitWords.length > 4) {
      return { relevant: false, reason: 'too-many-non-digits' };
    }

    if (qKey === 'phone') {
      const parsed = parsePhone(cleaned, lang);
      if (!parsed.valid) return { relevant: false, reason: 'invalid-phone' };
      return { relevant: true, exactMatch: false, value: parsed.value };
    }
    if (qKey === 'bankLast4') {
      const parsed = parseLast4(cleaned, lang);
      if (!parsed.valid) return { relevant: false, reason: 'invalid-last4' };
      return { relevant: true, exactMatch: false, value: parsed.value };
    }
    const val = qKey === 'plot' ? parsePlot(cleaned, lang) : parsePolicy(cleaned, lang);
    return val ? { relevant: true, exactMatch: false, value: val } : { relevant: false, reason: 'empty' };
  }

  if (qKey === 'bankName') {
    if (tokens.length > 6) {
      return { relevant: false, reason: 'bank-too-long' };
    }
    return { relevant: true, exactMatch: false, value: cleaned };
  }

  return { relevant: true, exactMatch: false, value: cleaned };
}
