import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { __resetCloudForTests, cloudListen, cloudStatus } from '../src/lib/cloudVoice.js';

// A fake microphone, recorder and audio engine, so the cloud listening path can run in Node.
let level; // function (msSinceStart) -> loudness 0..1
let ctxState;
let t0;

// Newer Node versions define a read-only global `navigator`, so replace it explicitly.
const setNavigator = (value) =>
  Object.defineProperty(globalThis, 'navigator', { value, configurable: true, writable: true });

class FakeCtx {
  constructor() {
    this.state = ctxState;
  }
  async resume() {} // a phone that refuses to resume keeps its state
  createAnalyser() {
    return {
      fftSize: 1024,
      getFloatTimeDomainData: (buf) => buf.fill(level(Date.now() - t0)),
    };
  }
  createMediaStreamSource() {
    return { connect() {} };
  }
  async decodeAudioData() {
    return { sampleRate: 48000, getChannelData: () => new Float32Array(48000).fill(0.1) };
  }
  async close() {}
}

class FakeRecorder {
  static isTypeSupported() {
    return true;
  }
  constructor() {
    this.state = 'inactive';
    this.mimeType = 'audio/webm';
  }
  start() {
    this.state = 'recording';
    t0 = Date.now();
  }
  stop() {
    this.state = 'inactive';
    this.ondataavailable({ data: new Blob([new Uint8Array(4000)]) });
    setTimeout(() => this.onstop(), 0);
  }
}

beforeEach(() => {
  __resetCloudForTests({ stt: true, tts: true });
  ctxState = 'running';
  level = (ms) => (ms > 450 && ms < 900 ? 0.3 : 0.001); // quiet, a short phrase, quiet
  setNavigator({ mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } });
  globalThis.MediaRecorder = FakeRecorder;
  globalThis.AudioContext = FakeCtx;
});
afterEach(() => {
  setNavigator(undefined);
  delete globalThis.MediaRecorder;
  delete globalThis.AudioContext;
});

const okFetch = (calls) => async (url, init) => {
  calls.push({ url, init });
  return new Response(JSON.stringify({ transcript: 'వరి' }), { status: 200 });
};

describe('cloud listening (fake microphone)', () => {
  it('records until the farmer stops, sends a WAV with the hint, returns the transcript', async () => {
    const calls = [];
    const r = await cloudListen('te-IN', { hint: 'crop', endSilenceMs: 400, noSpeechMs: 3000, maxMs: 6000 }, { fetchImpl: okFetch(calls) });
    expect(r).toMatchObject({ transcript: 'వరి', error: null });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('/api/stt?lang=te-IN&hint=crop');
    expect(calls[0].init.headers['Content-Type']).toBe('audio/wav');
    const wav = new Uint8Array(calls[0].init.body);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF');
  });

  it('does not spend an API call when nobody spoke', async () => {
    level = () => 0.001;
    const calls = [];
    const r = await cloudListen('te-IN', { noSpeechMs: 900 }, { fetchImpl: okFetch(calls) });
    expect(r.error).toBe('no-speech');
    expect(calls).toHaveLength(0);
  });

  it('still works when the browser keeps the audio meter suspended (blind recording)', async () => {
    ctxState = 'suspended';
    level = () => 0; // the meter would read silence forever
    const calls = [];
    const r = await cloudListen('hi-IN', { blindMs: 700 }, { fetchImpl: okFetch(calls) });
    expect(calls).toHaveLength(1); // it sent the audio instead of giving up
    expect(r.transcript).toBe('వరి');
  });

  it('pauses the cloud engine after two failures so the browser voice takes over', async () => {
    const bad = async () => new Response('{}', { status: 502 });
    for (let i = 0; i < 2; i += 1) {
      const r = await cloudListen('te-IN', { endSilenceMs: 400, noSpeechMs: 3000, maxMs: 6000 }, { fetchImpl: bad });
      expect(r).toMatchObject({ error: 'aborted', reason: 'cloud-failed' });
    }
    expect(cloudStatus().paused).toBe(true);
  });

  it('reports a blocked microphone as not-allowed', async () => {
    setNavigator({ mediaDevices: { getUserMedia: async () => { throw Object.assign(new Error('x'), { name: 'NotAllowedError' }); } } });
    const r = await cloudListen('te-IN', {}, { fetchImpl: okFetch([]) });
    expect(r.error).toBe('not-allowed');
  });
});
