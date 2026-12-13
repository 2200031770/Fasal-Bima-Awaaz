import { FLOW_STRINGS, flowStrings } from '../../src/config/flowStrings.js';
import { ALL_LANGUAGES, getLanguage } from '../../src/config/languages.js';

test('every one of the 10 languages has every flow string (no silent English)', () => {
  const keys = Object.keys(FLOW_STRINGS.en);
  eq(ALL_LANGUAGES.length, 10);
  for (const l of ALL_LANGUAGES) {
    if (l.code === 'en') continue;
    const missing = keys.filter((k) => !FLOW_STRINGS[l.code]?.[k]);
    eq(missing, [], `${l.code} missing`);
  }
});

test('non-English strings are really in that script, not copied English', () => {
  const same = [];
  for (const l of ALL_LANGUAGES) {
    if (l.code === 'en') continue;
    for (const k of Object.keys(FLOW_STRINGS.en)) if (FLOW_STRINGS[l.code][k] === FLOW_STRINGS.en[k]) same.push(`${l.code}.${k}`);
  }
  eq(same, []);
});

test('languages now carry the area and village questions and labels', () => {
  for (const l of ALL_LANGUAGES) {
    if (!l.questions.area || !l.questions.village) throw new Error(`${l.code} lacks area/village question`);
    if (!l.ui.summary.fieldLabels.area || !l.ui.summary.fieldLabels.village) throw new Error(`${l.code} lacks labels`);
  }
  eq(getLanguage('ta').questions.village, 'உங்கள் வயல் எந்த ஊரில் உள்ளது?');
});

test('flowStrings falls back to English for an unknown language', () => {
  eq(flowStrings('xx').modeTitle, 'What happened to your crop?');
});
