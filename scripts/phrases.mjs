// Run: node scripts/phrases.mjs   (writes scripts/phrases.json)
import fs from 'node:fs';
import { collectPhrases } from '../src/lib/phrases.js';

export const collect = () => collectPhrases();

if (import.meta.url === `file://${process.argv[1]}`) {
  const data = collect();
  fs.writeFileSync(new URL('./phrases.json', import.meta.url), JSON.stringify(data, null, 2));
  for (const [k, v] of Object.entries(data)) console.log(k, v.phrases.length, 'phrases');
}
