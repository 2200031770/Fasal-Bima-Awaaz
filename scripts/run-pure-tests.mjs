// Runs the plain-Node tests in tests/pure/*.mjs (no browser, no Vite needed).
// Usage: npm run test:pure
import { readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const dir = path.resolve('tests', 'pure');
let failed = 0;
let passed = 0;
globalThis.__tests = [];
globalThis.test = (name, fn) => globalThis.__tests.push({ name, fn });
globalThis.eq = (a, b, msg = '') => {
  const x = JSON.stringify(a);
  const y = JSON.stringify(b);
  if (x !== y) throw new Error(`${msg} expected ${y} got ${x}`);
};
for (const f of readdirSync(dir).filter((n) => n.endsWith('.mjs')).sort()) {
  globalThis.__tests = [];
  await import(pathToFileURL(path.join(dir, f)).href);
  for (const t of globalThis.__tests) {
    try {
      await t.fn();
      passed += 1;
      console.log(`  ok   ${f}: ${t.name}`);
    } catch (e) {
      failed += 1;
      console.log(`  FAIL ${f}: ${t.name}\n       ${e.message}`);
    }
  }
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
