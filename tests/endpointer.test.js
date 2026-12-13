import { describe, it, expect } from 'vitest';
import { createEndpointer } from '../src/lib/endpointer.js';

const run = (ep, levels, step = 50) => {
  let t = 0;
  for (const lv of levels) {
    t += step;
    const v = ep.push(lv, t);
    if (v) return { ...v, t };
  }
  return null;
};
const rep = (n, v) => Array(n).fill(v);

describe('endpointer', () => {
  it('finishes after speech then silence', () => {
    const ep = createEndpointer({ endSilenceMs: 1000 });
    const out = run(ep, [...rep(8, 0.003), ...rep(20, 0.1), ...rep(40, 0.003)]);
    expect(out.reason).toBe('silence');
    expect(ep.heard).toBe(true);
  });
  it('reports no-speech when nobody talks', () => {
    const ep = createEndpointer({ noSpeechMs: 2000 });
    expect(run(ep, rep(100, 0.004)).reason).toBe('no-speech');
    expect(ep.heard).toBe(false);
  });
  it('ignores a short click and stays in no-speech', () => {
    const ep = createEndpointer({ noSpeechMs: 2000 });
    const out = run(ep, [...rep(10, 0.004), 0.3, ...rep(100, 0.004)]);
    expect(out.reason).toBe('no-speech');
  });
  it('stops at the hard time limit', () => {
    const ep = createEndpointer({ maxMs: 3000, endSilenceMs: 99999 });
    expect(run(ep, rep(200, 0.1)).reason).toBe('max');
  });
  it('still hears a farmer who starts talking immediately', () => {
    const ep = createEndpointer({ endSilenceMs: 800 });
    const out = run(ep, [...rep(30, 0.09), ...rep(30, 0.004)]);
    expect(out.reason).toBe('silence');
  });
  it('keeps waiting through a short pause between digit groups', () => {
    const ep = createEndpointer({ endSilenceMs: 2600 });
    const out = run(ep, [...rep(8, 0.003), ...rep(10, 0.1), ...rep(30, 0.003), ...rep(10, 0.1), ...rep(80, 0.003)]);
    expect(out.t).toBeGreaterThan(3500);
  });
});
