import { it, expect } from 'vitest';
import { ALL_LANGUAGES } from '../src/config/languages.js';
import { parseDamage, parseWhen, parseCrop } from '../src/lib/parse.js';

it('quick pick labels parse in every language', () => {
  const bad = [];
  for (const L of ALL_LANGUAGES) {
    const dl = L.ui.summary.damageLabels;
    for (const k of ['hail', 'flood', 'landslide']) {
      if (parseDamage(dl[k], L) !== k) {
        bad.push(`${L.code} damage ${k} "${dl[k]}" -> ${parseDamage(dl[k], L)}`);
      }
    }
    if (parseDamage(dl.other, L) !== 'other') {
      bad.push(`${L.code} damage other "${dl.other}" -> ${parseDamage(dl.other, L)}`);
    }
    const wl = L.ui.summary.whenLabels;
    const exp = { today: 0, yesterday: 1, twoDaysAgo: 2 };
    for (const k of Object.keys(exp)) {
      const r = parseWhen(wl[k], L);
      if (!r || r.dayOffset !== exp[k]) {
        bad.push(`${L.code} when ${k} "${wl[k]}" -> ${JSON.stringify(r)}`);
      }
    }
    for (const chip of L.ui.summary.cropChips || []) {
      const label = typeof chip === 'string' ? chip : chip.label || chip.name;
      const r = parseCrop(label, L);
      if (!r) bad.push(`${L.code} crop chip "${label}" -> null`);
    }
  }
  expect(bad).toEqual([]);
});
