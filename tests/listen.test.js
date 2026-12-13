import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { listen, stopListening, summarizeSession } from '../src/lib/speech.js';

/**
 * A fake browser SpeechRecognition. Tests drive it with .emit(items) and .end().
 * items: [{ text, isFinal, confidence }]
 */
let instances = [];

class FakeRecognition {
  constructor() {
    this.started = false;
    this.stopped = false;
    instances.push(this);
  }
  start() {
    this.started = true;
    setTimeout(() => this.onstart && this.onstart(), 0);
  }
  stop() {
    this.stopped = true;
    setTimeout(() => this.onend && this.onend(), 0);
  }
  abort() {
    this.stopped = true;
    setTimeout(() => this.onend && this.onend(), 0);
  }
  emit(items) {
    const results = items.map((it) => {
      const r = [{ transcript: it.text, confidence: it.confidence ?? 0 }];
      r.isFinal = Boolean(it.isFinal);
      return r;
    });
    this.onresult && this.onresult({ resultIndex: 0, results });
  }
  fail(code) {
    this.onerror && this.onerror({ error: code });
  }
  end() {
    this.onend && this.onend();
  }
}

const last = () => instances[instances.length - 1];

beforeEach(() => {
  instances = [];
  vi.useFakeTimers();
  globalThis.window = { webkitSpeechRecognition: FakeRecognition, isSecureContext: true };
});

afterEach(() => {
  stopListening();
  vi.runAllTimers();
  vi.useRealTimers();
  delete globalThis.window;
});

describe('summarizeSession', () => {
  it('keeps every final segment in order and appends the newest interim piece', () => {
    const s = summarizeSession([
      { text: '98765', alts: ['98765'], isFinal: true, confidence: 0.9 },
      { text: '43', alts: ['43'], isFinal: false, confidence: 0 },
    ]);
    expect(s.text).toBe('98765 43');
  });

  it('ignores an Android style duplicate (isFinal with confidence 0) before the real final', () => {
    const s = summarizeSession([
      { text: 'hello', alts: ['hello'], isFinal: true, confidence: 0 },
      { text: 'hello', alts: ['hello'], isFinal: true, confidence: 0.92 },
    ]);
    expect(s.text).toBe('hello');
  });

  it('treats finals as real when the engine never reports confidence', () => {
    const s = summarizeSession([
      { text: 'nine eight', alts: ['nine eight'], isFinal: true, confidence: 0 },
      { text: 'seven six', alts: ['seven six'], isFinal: true, confidence: 0 },
    ]);
    expect(s.text).toBe('nine eight seven six');
  });
});

describe('listen: numbers said with pauses', () => {
  it('does NOT stop at the first pause: joins two segments of a phone number', async () => {
    const live = [];
    const p = listen('te-IN', {
      mode: 'digits',
      onInterim: (t) => live.push(t),
      isComplete: (t) => t.replace(/\D/g, '').length >= 10,
    });
    await vi.advanceTimersByTimeAsync(10);
    const rec = last();
    rec.emit([{ text: '98765', isFinal: true, confidence: 0.9 }]);
    // farmer pauses 1.5 s (less than the 2.6 s digit silence): the call must still be open
    await vi.advanceTimersByTimeAsync(1500);
    rec.emit([
      { text: '98765', isFinal: true, confidence: 0.9 },
      { text: '43210', isFinal: true, confidence: 0.9 },
    ]);
    await vi.advanceTimersByTimeAsync(2000);
    const out = await p;
    expect(out.error).toBeNull();
    expect(out.transcript).toBe('98765 43210');
    expect(live[live.length - 1]).toBe('98765 43210');
  });

  it('finishes quickly once the number is complete (does not wait for long silence)', async () => {
    const p = listen('en-IN', {
      mode: 'digits',
      isComplete: (t) => t.replace(/\D/g, '').length >= 10,
    });
    await vi.advanceTimersByTimeAsync(10);
    last().emit([{ text: '9876543210', isFinal: true, confidence: 0.9 }]);
    let done = false;
    p.then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(1400); // grace 0.9 s + stop round trip, far below 2.6 s
    expect(done).toBe(true);
    expect((await p).transcript).toBe('9876543210');
  });

  it('keeps what was heard when the browser ends the session by itself, then restarts', async () => {
    const p = listen('hi-IN', { mode: 'digits' });
    await vi.advanceTimersByTimeAsync(10);
    const first = last();
    first.emit([{ text: '98765', isFinal: true, confidence: 0.9 }]);
    first.end(); // Chrome closed the session (Android does this quickly)
    await vi.advanceTimersByTimeAsync(300);
    expect(instances.length).toBe(2); // restarted
    const second = last();
    second.emit([{ text: '43210', isFinal: true, confidence: 0.9 }]);
    await vi.advanceTimersByTimeAsync(3500);
    const out = await p;
    expect(out.transcript).toBe('98765 43210');
    expect(out.error).toBeNull();
  });

  it('continues a partial number using carry', async () => {
    const p = listen('en-IN', {
      mode: 'digits',
      carry: '98765',
      isComplete: (t) => t.replace(/\D/g, '').length >= 10,
    });
    await vi.advanceTimersByTimeAsync(10);
    last().emit([{ text: '43210', isFinal: true, confidence: 0.9 }]);
    await vi.advanceTimersByTimeAsync(1500);
    expect((await p).transcript).toBe('98765 43210');
  });
});

describe('listen: silence, stopping and errors', () => {
  it('ignores no-speech errors and keeps waiting up to noSpeechMs', async () => {
    const p = listen('en-IN', { noSpeechMs: 6000 });
    await vi.advanceTimersByTimeAsync(10);
    last().fail('no-speech');
    last().end();
    await vi.advanceTimersByTimeAsync(300);
    expect(instances.length).toBe(2); // restarted instead of failing
    await vi.advanceTimersByTimeAsync(7000);
    const out = await p;
    expect(out.error).toBe('no-speech');
  });

  it('returns what was heard when the user taps stop (manual finish)', async () => {
    const p = listen('en-IN', { mode: 'digits' });
    await vi.advanceTimersByTimeAsync(10);
    last().emit([{ text: '12345', isFinal: false, confidence: 0 }]);
    stopListening();
    await vi.advanceTimersByTimeAsync(50);
    const out = await p;
    expect(out.transcript).toBe('12345');
    expect(out.error).toBeNull();
  });

  it('reports permission denied as an error when nothing was heard', async () => {
    const p = listen('en-IN');
    await vi.advanceTimersByTimeAsync(10);
    last().fail('not-allowed');
    expect((await p).error).toBe('not-allowed');
  });

  it('keeps partial text when the network drops after speech was heard', async () => {
    const p = listen('en-IN', { mode: 'digits' });
    await vi.advanceTimersByTimeAsync(10);
    last().emit([{ text: '98765', isFinal: true, confidence: 0.9 }]);
    last().fail('network');
    const out = await p;
    expect(out.transcript).toBe('98765');
    expect(out.error).toBeNull();
    expect(out.interrupted).toBe('network');
  });

  it('gives up after repeated instant session failures (microphone busy)', async () => {
    const p = listen('en-IN');
    for (let i = 0; i < 4; i += 1) {
      await vi.advanceTimersByTimeAsync(10);
      last().end();
      await vi.advanceTimersByTimeAsync(300);
    }
    expect((await p).error).toBe('aborted');
  });

  it('never runs two listens at once', async () => {
    listen('en-IN');
    await vi.advanceTimersByTimeAsync(10);
    const second = await listen('en-IN');
    expect(second.error).toBe('aborted');
  });
});
