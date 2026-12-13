import { describe, it, expect } from 'vitest';
import { buildProofText, copyText, formatStamp, getLocation, mapsLink, shareProof, whatsappLink } from '../src/lib/evidence.js';
import { proofStrings } from '../src/config/proofStrings.js';

const s = proofStrings('en');
const rows = [
  { label: 'Crop', value: 'Paddy' },
  { label: 'Policy / App. no.', value: '' },
];
const now = new Date(2026, 11, 12, 10, 30); // 12 Dec 2026, 10:30

describe('proof text', () => {
  it('includes details, a map link, photo count, time stamp and time left', () => {
    const eventTime = new Date(2026, 11, 11, 10, 30); // 24 h ago -> 48 h left
    const t = buildProofText({
      rows, farmerName: 'Ravi', stateName: 'Telangana', location: { lat: 17.385, lng: 78.4867, accuracy: 12.4 },
      photoCount: 2, eventTime, now, s,
    });
    expect(t).toContain('NOT an official filing');
    expect(t).toContain('Name: Ravi');
    expect(t).toContain('Crop: Paddy');
    expect(t).toContain('Policy / App. no.: not provided');
    expect(t).toContain('https://www.google.com/maps?q=17.385000,78.486700 (about 12 m)');
    expect(t).toContain('Photos taken on the phone: 2');
    expect(t).toContain('Prepared at: 12-12-2026 10:30');
    expect(t).toContain('48 h 0 min');
  });

  it('says the window may be over after 72 hours, and never shows negative time', () => {
    const eventTime = new Date(2026, 11, 8, 10, 30);
    const t = buildProofText({ rows, photoCount: 0, eventTime, now, s });
    expect(t).toContain('may already be over');
    expect(t).not.toMatch(/-\d+ (h|min)/);
  });

  it('leaves out location and photos when there are none', () => {
    const t = buildProofText({ rows, photoCount: 0, now, s });
    expect(t).not.toContain('maps');
    expect(t).not.toContain('Photos taken');
  });

  it('formats links and stamps', () => {
    expect(mapsLink(1, 2)).toBe('https://www.google.com/maps?q=1.000000,2.000000');
    expect(whatsappLink('a b\nc')).toBe('https://wa.me/?text=a%20b%0Ac');
    expect(formatStamp(new Date(2026, 0, 5, 9, 7))).toBe('05-01-2026 09:07');
  });

  it('has Telugu and Hindi strings with English as the fallback', () => {
    expect(proofStrings('te').addPhoto).not.toBe(s.addPhoto);
    expect(proofStrings('hi').addLocation).not.toBe(s.addLocation);
    expect(proofStrings('ta').addPhoto).toBe(s.addPhoto);
    expect(proofStrings('te').messageHeader).toBe(s.messageHeader);
  });
});

describe('location', () => {
  const geoOk = { getCurrentPosition: (ok) => ok({ coords: { latitude: 17.1, longitude: 78.2, accuracy: 20 }, timestamp: 5 }) };
  it('returns coordinates', async () => {
    expect(await getLocation({ geo: geoOk })).toMatchObject({ lat: 17.1, lng: 78.2, accuracy: 20 });
  });
  it('maps denial, timeout, unavailable and missing support to codes', async () => {
    const fail = (code) => ({ getCurrentPosition: (_ok, bad) => bad({ code }) });
    expect(await getLocation({ geo: fail(1) })).toEqual({ error: 'denied' });
    expect(await getLocation({ geo: fail(3) })).toEqual({ error: 'timeout' });
    expect(await getLocation({ geo: fail(2) })).toEqual({ error: 'unavailable' });
    expect(await getLocation({ geo: null })).toEqual({ error: 'unsupported' });
  });
  it('never hangs if the phone never answers', async () => {
    const silent = { getCurrentPosition: () => {} };
    expect(await getLocation({ geo: silent, timeoutMs: 20 })).toEqual({ error: 'timeout' });
  });
});

describe('share', () => {
  it('shares text and photos when the phone allows files', async () => {
    let got;
    const nav = { canShare: () => true, share: async (d) => { got = d; } };
    expect(await shareProof({ text: 't', files: ['f'], nav })).toBe('shared');
    expect(got).toEqual({ text: 't', files: ['f'] });
  });
  it('shares text only when files are not allowed', async () => {
    let got;
    const nav = { canShare: () => false, share: async (d) => { got = d; } };
    await shareProof({ text: 't', files: ['f'], nav });
    expect(got).toEqual({ text: 't' });
  });
  it('reports cancel and unsupported', async () => {
    const cancel = { share: async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }); } };
    expect(await shareProof({ text: 't', nav: cancel })).toBe('cancelled');
    expect(await shareProof({ text: 't', nav: {} })).toBe('unsupported');
  });
  it('copies to the clipboard when available', async () => {
    let saved = '';
    expect(await copyText('hi', { clipboard: { writeText: async (t) => { saved = t; } } })).toBe(true);
    expect(saved).toBe('hi');
    expect(await copyText('hi', {})).toBe(false);
  });
});
