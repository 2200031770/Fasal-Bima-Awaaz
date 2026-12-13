// One command for both services: `npm run dev` starts the Node voice backend AND Vite.
// Pure Node, so it behaves the same on Windows, macOS and Linux (no "PORT=3001 cmd" syntax).
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...process.env, PORT: process.env.PORT || '3001' };
const node = process.execPath;
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');

const children = [
  spawn(node, ['--watch', path.join(root, 'server', 'index.js')], { cwd: root, env, stdio: 'inherit' }),
  spawn(node, [viteBin], { cwd: root, env, stdio: 'inherit' }),
];

let closing = false;
function shutdown(code = 0) {
  if (closing) return;
  closing = true;
  for (const c of children) {
    try { c.kill(); } catch { /* already gone */ }
  }
  setTimeout(() => process.exit(code), 200);
}
children.forEach((c) => c.on('exit', (code) => shutdown(code || 0)));
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
