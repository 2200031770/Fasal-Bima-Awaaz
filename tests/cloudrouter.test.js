import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { __resetCloudForTests, cloudStatus, probeCloudVoice } from '../src/lib/cloudVoice.js';
import { getVoiceEngines, speak } from '../src/lib/speech.js';

class FakeUtterance {
  constructor(text) {
    this.text = text;
  }
}

beforeEach(() => {
  __resetCloudForTests();
  const synth = {
    spoken: [],
    speaking: false,
    pending: false,
    getVoices: () => [{ name: 'Google हिन्दी', lang: 'hi-IN' }],
    cancel() {},
    speak(u) {
      this.spoken.push(u.text);
      setTimeout(() => u.onend && u.onend(), 0);
    },
    addEventListener() {},
    removeEventListener() {},
  };
  globalThis.window = { speechSynthesis: synth, isSecureContext: true };
  globalThis.SpeechSynthesisUtterance = FakeUtterance;
});
afterEach(() => {
  delete globalThis.window;
  delete globalThis.SpeechSynthesisUtterance;
  delete globalThis.Audio;
  vi.restoreAllMocks();
});

describe('cloud status probe', () => {
  it('turns on when the server says it has a key', async () => {
    const f = async () => new Response(JSON.stringify({ stt: true, tts: true }));
    expect(await probeCloudVoice(f)).toMatchObject({ stt: true, tts: true });
  });
  it('stays off when the server is unreachable', async () => {
    const f = async () => {
      throw new Error('down');
    };
    expect(await probeCloudVoice(f)).toMatchObject({ stt: false, tts: false });
  });
});

describe('speak routing', () => {
  it('uses the browser voice when cloud is off', async () => {
    const res = await speak('namaste', 'hi-IN');
    expect(res.spoken).toBe(true);
    expect(window.speechSynthesis.spoken).toEqual(['namaste']);
    expect(getVoiceEngines().speak).toBe('browser');
  });
  it('falls back to the browser voice when the cloud call fails', async () => {
    __resetCloudForTests({ tts: true });
    globalThis.Audio = class {};
    globalThis.fetch = vi.fn(async () => new Response('{}', { status: 502 }));
    const res = await speak('namaste', 'hi-IN');
    expect(res.spoken).toBe(true);
    expect(window.speechSynthesis.spoken).toEqual(['namaste']);
  });
  it('pauses the cloud engine after repeated failures', async () => {
    __resetCloudForTests({ tts: true });
    globalThis.Audio = class {};
    globalThis.fetch = vi.fn(async () => new Response('{}', { status: 502 }));
    await speak('a', 'hi-IN');
    await speak('b', 'hi-IN');
    expect(cloudStatus().paused).toBe(true);
    const callsBefore = globalThis.fetch.mock.calls.length;
    await speak('c', 'hi-IN');
    expect(globalThis.fetch.mock.calls.length).toBe(callsBefore);
  });
});
