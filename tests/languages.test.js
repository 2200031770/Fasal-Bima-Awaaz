import { describe, it, expect } from 'vitest';
import { LANGUAGES, ALL_LANGUAGES, FULL_LANGUAGES, BETA_LANGUAGES, collectContentWords } from '../src/config/languages.js';
import { PMFBY_RULES } from '../src/config/rules.js';
import { normalize, parseDamage, parseWhen, parseCrop, parsePlot } from '../src/lib/parse.js';

const REQUIRED_QUESTIONS = [
  'damageType',
  'when',
  'crop',
  'plot',
  'policy',
  'phone',
  'bankName',
  'bankLast4',
];

const ALL_LANG_CODES = [
  'te', 'hi', 'en', 'mr', 'ta', 'kn', 'bn', 'gu', 'ml', 'pa', 'ur', 'ne', 'or', 'as',
];

describe('languages config', () => {
  it('defines all 14 configured languages with reviewStatus', () => {
    expect(ALL_LANGUAGES.map((l) => l.code).sort()).toEqual([...ALL_LANG_CODES].sort());
    expect(FULL_LANGUAGES.length).toBe(14);
    expect(BETA_LANGUAGES.length).toBe(0);
    for (const lang of ALL_LANGUAGES) {
      expect(lang.status).toBe('full');
      expect(['draft', 'unreviewed', 'unverified']).toContain(lang.reviewStatus);
    }
  });

  it('has every required key for all languages', () => {
    for (const lang of ALL_LANGUAGES) {
      expect(lang.code).toBeTruthy();
      expect(lang.name).toBeTruthy();
      expect(lang.englishName).toBeTruthy();
      expect(lang.speechCode).toBeTruthy();
      expect(lang.status).toBe('full');
      expect(lang.greeting).toBeTruthy();
      expect(lang.confirm).toBeTruthy();
      expect(lang.retry).toBeTruthy();
      expect(lang.ui?.disclaimer).toBeTruthy();
      expect(lang.yes.length).toBeGreaterThan(0);
      expect(lang.no.length).toBeGreaterThan(0);
      expect(lang.fillers.length).toBeGreaterThan(0);
      expect(lang.correctionMarkers.length).toBeGreaterThan(0);

      for (const qKey of REQUIRED_QUESTIONS) {
        expect(lang.questions[qKey]).toBeTruthy();
      }
      for (let d = 0; d <= 9; d += 1) {
        expect(lang.digitWords[d]?.length).toBeGreaterThan(0);
      }
      expect(lang.when.today.length).toBeGreaterThan(0);
      expect(lang.when.yesterday.length).toBeGreaterThan(0);
      expect(lang.when.twoDaysAgo.length).toBeGreaterThan(0);
      expect(lang.timeOfDay.morning.length).toBeGreaterThan(0);
      expect(lang.timeOfDay.afternoon.length).toBeGreaterThan(0);
      expect(lang.timeOfDay.evening.length).toBeGreaterThan(0);
      expect(lang.timeOfDay.night.length).toBeGreaterThan(0);
      expect(lang.damage.hail.length).toBeGreaterThan(0);
      expect(lang.damage.flood.length).toBeGreaterThan(0);
      expect(lang.damage.landslide.length).toBeGreaterThan(0);
      expect(Object.keys(lang.crops).length).toBeGreaterThan(5);
    }
  });

  it('has no filler word that is also a content word in the same language', () => {
    for (const lang of Object.values(LANGUAGES)) {
      const contentWords = collectContentWords(lang);
      for (const filler of lang.fillers) {
        const normFiller = normalize(filler);
        expect(contentWords.has(normFiller)).toBe(false);
      }
    }
  });

  it('parses real sentences and inflections across all 10 languages accurately', () => {
    expect(parseDamage('Vadagallu padi panta paadaipoyindi', LANGUAGES.te)).toBe('hail');
    expect(parseDamage('వరదలు వచ్చాయి', LANGUAGES.te)).toBe('flood');
    expect(parseDamage('Ola girne se fasal kharab ho gayi', LANGUAGES.hi)).toBe('hail');
    expect(parseDamage('गारपीट झाली', LANGUAGES.mr)).toBe('hail');
    expect(parseDamage('கல் மழை பெய்தது', LANGUAGES.ta)).toBe('hail');
    expect(parseDamage('ಭೂಕುಸಿತ ಆಯಿತು', LANGUAGES.kn)).toBe('landslide');
    expect(parseDamage('শিলাবৃষ্টি হয়েছে', LANGUAGES.bn)).toBe('hail');
    expect(parseDamage('કરા પડ્યા', LANGUAGES.gu)).toBe('hail');
    expect(parseDamage('ആലിപ്പഴം വീണു', LANGUAGES.ml)).toBe('hail');
    expect(parseDamage('ਗੜੇਮਾਰੀ ਹੋਈ', LANGUAGES.pa)).toBe('hail');
    expect(parseWhen('um... ninna raatri', LANGUAGES.te)).toEqual({ dayOffset: 1, hour: 22 });
    expect(parseWhen('uh... kal raat', LANGUAGES.hi)).toEqual({ dayOffset: 1, hour: 22 });
    expect(parseCrop('Vari', LANGUAGES.te)).toBe('Paddy');
    expect(parseCrop('వరిపంట', LANGUAGES.te)).toBe('Paddy');
    expect(parseCrop('Dhaan', LANGUAGES.hi)).toBe('Paddy');
    expect(parsePlot('ek chaar do slash teen', LANGUAGES.hi)).toBe('142/3');
    for (const lang of ALL_LANGUAGES) {
      expect(lang.ui?.voiceCheckLink).toBeTruthy();
      expect(lang.ui?.summary?.callScriptPrefix).toBeTruthy();
      expect(lang.ui?.summary?.callHelplineButton).toContain('14447');
    }
  });

  it('marks every PMFBY rule with a website verification note', () => {
    expect(PMFBY_RULES.reportingWindowHours.value).toBe(72);
    expect(PMFBY_RULES.reportingWindowHours.note).toMatch(/verify on the official pmfby website/i);
    expect(PMFBY_RULES.requiredDetails.note).toMatch(/verify on the official pmfby website/i);
    for (const ch of PMFBY_RULES.officialChannels) {
      expect(ch.note).toMatch(/verify on the official pmfby website/i);
    }
  });
});
