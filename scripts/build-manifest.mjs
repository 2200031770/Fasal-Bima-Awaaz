// Builds public/audio/manifest.json from the files that are actually there:
//   public/audio/<lang>/<hash>.<wav|mp3|webm|ogg|m4a>  ->  { "<lang>": { "<hash>": "<file>" } }
// Runs automatically before every build, so dropping files in the folder is all you ever do.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('public/audio');
fs.mkdirSync(root, { recursive: true });
const manifest = {};
let total = 0;
for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const files = fs.readdirSync(path.join(root, entry.name)).filter((f) => /^[0-9a-f]{8}\.(wav|mp3|webm|ogg|m4a)$/.test(f));
  if (!files.length) continue;
  manifest[entry.name] = {};
  for (const f of files) {
    manifest[entry.name][f.slice(0, 8)] = f;
    total += 1;
  }
}
fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify(manifest));
console.log(`audio manifest: ${total} clips in ${Object.keys(manifest).length} language(s)`);
