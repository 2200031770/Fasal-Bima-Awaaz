import { describe, it, expect } from 'vitest';
import { checkRelevance } from '../src/lib/relevance.js';
import { ALL_LANGUAGES, LANGUAGES } from '../src/config/languages.js';

describe('relevance gate', () => {
  it('rejects off-topic chatter for damageType and accepts matched damage or otherWords', () => {
    expect(checkRelevance('damageType', 'hello how are you', LANGUAGES.en).relevant).toBe(false);
    expect(checkRelevance('damageType', 'hailstorm', LANGUAGES.en)).toMatchObject({
      relevant: true,
      value: 'hail',
    });
    expect(checkRelevance('damageType', 'something else', LANGUAGES.en)).toMatchObject({
      relevant: true,
      value: 'other',
    });
  });

  it('requires a recognised day for when', () => {
    expect(checkRelevance('when', 'morning', LANGUAGES.en).relevant).toBe(false);
    expect(checkRelevance('when', 'yesterday morning', LANGUAGES.en).relevant).toBe(true);
  });

  it('accepts known crops, short unknown crops, and rejects long off-topic crop sentences', () => {
    expect(checkRelevance('crop', 'Paddy', LANGUAGES.en)).toMatchObject({
      relevant: true,
      exactMatch: true,
      value: 'Paddy',
    });
    expect(checkRelevance('crop', 'dragonfruit', LANGUAGES.en)).toMatchObject({
      relevant: true,
      needsCropConfirm: true,
      value: 'dragonfruit',
    });
    expect(checkRelevance('crop', 'please tell me what to do now friend', LANGUAGES.en).relevant).toBe(false);
  });

  it('validates numeric questions and rejects chatter', () => {
    expect(checkRelevance('phone', '9876543210', LANGUAGES.en).relevant).toBe(true);
    expect(checkRelevance('phone', 'my name is ramesh', LANGUAGES.en).relevant).toBe(false);
    expect(checkRelevance('bankLast4', '1234', LANGUAGES.en).relevant).toBe(true);
    expect(checkRelevance('bankLast4', '12', LANGUAGES.en).relevant).toBe(false);
  });

  it('has reviewStatus on every configured language', () => {
    for (const lang of ALL_LANGUAGES) {
      expect(['draft', 'unreviewed', 'unverified']).toContain(lang.reviewStatus);
    }
  });
});
