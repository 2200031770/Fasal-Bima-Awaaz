import { extractFromStory, missingFields } from '../../src/lib/extract.js';
import { getLanguage } from '../../src/config/languages.js';

const en = getLanguage('en');
const te = getLanguage('te');
const hi = getLanguage('hi');
const ta = getLanguage('ta');

const vals = (r) => Object.fromEntries(Object.entries(r.fields).map(([k, f]) => [k, f.value]));

test('english story: crop, damage, when, area found; survey/policy/phone NOT invented', () => {
  const r = extractFromStory('My name is Ramesh. I grow paddy. Heavy flood yesterday evening damaged about 2 acres in Ramapuram village.', en);
  const v = vals(r);
  eq(v.crop, 'Paddy');
  eq(v.damageType, 'flood');
  eq(v.when.dayOffset, 1);
  eq(v.area, { amount: 2, unit: 'acre' });
  eq(v.village, 'Ramapuram');
  eq(v.plot, undefined);
  eq(v.policy, undefined);
  eq(v.phone, undefined);
});

test('every extracted field starts as heard, never confirmed, and keeps its evidence', () => {
  const r = extractFromStory('hailstorm today, cotton, one acre', en);
  for (const f of Object.values(r.fields)) {
    eq(f.status, 'heard');
    eq(f.source, 'voice');
    if (!f.evidence) throw new Error('no evidence kept');
  }
});

test('survey number is taken only after the marker word, with the slash kept', () => {
  const r = extractFromStory('my survey number is 142 slash 3 and cotton got hail', en);
  eq(vals(r).plot, '142/3');
  const r2 = extractFromStory('survey number 142/3', en);
  eq(vals(r2).plot, '142/3');
});

test('a 10-digit mobile is a phone; the survey digits are not mistaken for it', () => {
  const r = extractFromStory('survey number 142 slash 3, my number is 9 8 7 6 5 4 3 2 1 0', en);
  eq(vals(r).phone, '9876543210');
  eq(vals(r).plot, '142/3');
});

test('a number that is not a valid mobile is not made into a phone', () => {
  const r = extractFromStory('policy number 1234567890', en);
  eq(vals(r).phone, undefined); // starts with 1: not a valid mobile, and it was claimed by the policy marker
  eq(vals(r).policy, '1234567890');
});

test('empty or unrelated talk gives nothing', () => {
  eq(Object.keys(extractFromStory('', en).fields), []);
  eq(Object.keys(extractFromStory('hello how are you today', en).fields).filter((k) => k !== 'when'), []);
});

test('telugu story with native numerals and unit', () => {
  const r = extractFromStory('నిన్న సాయంత్రం వడగళ్ల వాన పడింది. నా వరి పంట 2 ఎకరాలు దెబ్బతింది', te);
  const v = vals(r);
  eq(v.damageType, 'hail');
  eq(v.when.dayOffset, 1);
  eq(v.crop, 'Paddy');
  eq(v.area, { amount: 2, unit: 'acre' });
});

test('hindi story: half acre and native digits', () => {
  const r = extractFromStory('कल बाढ़ आई, मेरा धान आधा एकड़ खराब हो गया। खसरा नंबर ४५', hi);
  const v = vals(r);
  eq(v.damageType, 'flood');
  eq(v.crop, 'Paddy');
  eq(v.area, { amount: 0.5, unit: 'acre' });
  eq(v.plot, '45');
});

test('tamil story', () => {
  const r = extractFromStory('நேற்று வெள்ளம் வந்தது. என் நெல் 3 ஏக்கர் அழிந்தது', ta);
  const v = vals(r);
  eq(v.damageType, 'flood');
  eq(v.crop, 'Paddy');
  eq(v.area, { amount: 3, unit: 'acre' });
});

test('missing list: only what was not provided, and not-insured drops the policy question', () => {
  const answers = { damageType: 'flood', when: { dayOffset: 1 }, crop: 'Paddy', area: null, plot: null, village: 'X', policy: null, phone: null };
  eq(missingFields(answers), ['area', 'plot', 'policy', 'phone']);
  eq(missingFields(answers, { insured: false }), ['area', 'plot', 'phone']);
  eq(missingFields(answers, { skipped: ['plot', 'area'] }), ['policy', 'phone']);
});

test('name: only after a "my name is" phrase, in english, telugu, hindi', () => {
  eq(vals(extractFromStory('My name is Ramesh, I grow paddy', en)).name, 'Ramesh');
  eq(vals(extractFromStory('నా పేరు రమేష్ నేను వరి వేశాను', te)).name, 'రమేష్');
  eq(vals(extractFromStory('मेरा नाम सुरेश है', hi)).name, 'सुरेश');
  eq(vals(extractFromStory('I am growing paddy', en)).name, undefined); // "i am growing" is not a name
  eq(vals(extractFromStory('flood damaged my paddy', en)).name, undefined);
});

import { parseArea, parseVillage } from '../../src/lib/extract.js';
test('parseArea needs a unit; parseVillage rejects digits and long talk', () => {
  eq(parseArea('2 acres', en).displayValue, '2 acre');
  eq(parseArea('two', en), null);
  eq(parseVillage('village Rampur', en).value, 'Rampur');
  eq(parseVillage('it was 5 km away from town and the road', en), null);
});
