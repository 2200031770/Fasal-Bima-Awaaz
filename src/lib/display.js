import { formatArea } from './extract.js';

/** Human text for one report field, in the farmer's language. Used by the story, summary and read-back screens. */
export function whenText(when, lang) {
  if (!when || typeof when !== 'object') return '';
  const l = lang.ui.summary.whenLabels;
  const day = when.dayOffset === 0 ? l.today : when.dayOffset === 1 ? l.yesterday : l.twoDaysAgo;
  const period = { 8: l.morning, 14: l.afternoon, 18: l.evening, 22: l.night }[when.hour];
  return period ? `${day}, ${period}` : day;
}

export function fieldText(key, answers, lang) {
  const v = answers?.[key];
  if (v === null || v === undefined || v === '') return '';
  if (key === 'damageType') return lang.ui.summary.damageLabels[v] || String(v);
  if (key === 'when') return whenText(v, lang);
  if (key === 'area') return formatArea(v);
  return String(v);
}

export const DIGIT_FIELDS = new Set(['plot', 'policy', 'phone']);
