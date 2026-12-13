import { readdirSync, readFileSync } from 'node:fs';
import { FLOW_STRINGS } from '../../src/config/flowStrings.js';

// Every t.something a screen reads must exist in English (the fallback), or the screen shows blanks.
test('every flow string used by a component exists in English', () => {
  const used = new Set();
  for (const f of readdirSync('src/components').filter((n) => n.endsWith('.jsx'))) {
    const src = readFileSync(`src/components/${f}`, 'utf8');
    if (!src.includes('flowStrings(')) continue;
    for (const m of src.matchAll(/\bt\.([A-Za-z_][A-Za-z0-9_]*)/g)) used.add(m[1]);
  }
  const missing = [...used].filter((k) => !FLOW_STRINGS.en[k]);
  eq(missing, []);
});

test('the main journey strings exist in all 10 languages (not English fallback)', () => {
  const must = ['askLanguage', 'modeTitle', 'storyTitle', 'guidedTitle', 'storyPrompt', 'fieldTitle', 'allCorrectQ', 'notFiled', 'st_missing', 'photoTake'];
  const bad = [];
  for (const code of Object.keys(FLOW_STRINGS)) {
    if (code === 'en') continue;
    for (const k of must) if (!FLOW_STRINGS[code][k]) bad.push(`${code}.${k}`);
  }
  eq(bad, []);
});
