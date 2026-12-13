import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, cleanKey } from './sarvam.js';
import { createApp } from './app.js';

// Tiny .env reader (no dependency). Real environment variables win over the file.
// Resolved from this file, not from the terminal's working directory.
const ENV_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.env');
function loadDotEnv(file = ENV_FILE) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
    if (!m || line.trim().startsWith('#')) continue;
    const val = m[2].replace(/^(['"])(.*)\1$/, '$2');
    if (process.env[m[1]] === undefined) process.env[m[1]] = val;
  }
}

loadDotEnv();
const cfg = loadConfig();

function keyWarnings() {
  const out = [];
  const raw = process.env.SARVAM_API_KEY;
  if (raw !== undefined && raw !== cleanKey(raw)) out.push('SARVAM_API_KEY had spaces, quotes or line breaks around it. They were removed for you.');
  if (cfg.apiKey && !/^sk_/.test(cfg.apiKey)) out.push('SARVAM_API_KEY does not start with "sk_". Copy it again from dashboard.sarvam.ai.');
  if (cfg.groqApiKey && !/^gsk_/.test(cfg.groqApiKey)) out.push('GROQ_API_KEY does not start with "gsk_". Copy it again from console.groq.com.');
  if (!cfg.apiKey && !cfg.groqApiKey && !cfg.disabled) out.push('No SARVAM_API_KEY or GROQ_API_KEY found. Put them in the .env file next to docker-compose.yml.');
  return out;
}

createApp(cfg).listen(cfg.port, '0.0.0.0', async () => {
  const mode = cfg.disabled ? 'OFF (DISABLE_CLOUD_VOICE)' : cfg.apiKey ? 'ON (Sarvam)' : cfg.groqApiKey ? 'ON (Groq only)' : 'OFF (no keys, browser voice only)';
  console.log(`Fasal Bima Awaaz on http://localhost:${cfg.port}  cloud voice: ${mode}`);
  keyWarnings().forEach((w) => console.warn(`[setup] WARNING: ${w}`));
  if (cfg.disabled || (!cfg.apiKey && !cfg.groqApiKey)) return;
  // Prove the keys now, so a bad key shows up here and not in front of the judges.
  try {
    const r = await fetch(`http://127.0.0.1:${cfg.port}/api/voice/selftest`);
    const j = await r.json();
    for (const [name, p] of Object.entries(j.providers || {})) {
      const label = { sarvam: 'Sarvam speaking', sarvamStt: 'Sarvam listening', groq: 'Groq listening' }[name] || name;
      console.log(`[setup] ${label}: ${p.ok ? 'OK' : `FAILED (${p.error || 'error'}${p.status ? ` ${p.status}` : ''})`}`);
    }
    if (!j.ok) console.error('[setup] A key check FAILED. Open /api/voice/selftest, then see README "If the key fails".');
  } catch (err) {
    console.error('[setup] Could not run the key check:', err?.message);
  }
});
