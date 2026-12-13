import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { probeCloudVoice, watchCloudVoice } from './lib/cloudVoice.js';
import { loadAudioPack } from './lib/audioPack.js';

// Ask our server whether cloud voice is configured (never blocks the app for long).
const probe = Promise.race([
  Promise.all([probeCloudVoice(), loadAudioPack()]),
  new Promise((r) => setTimeout(r, 1500)),
]);

probe.finally(() => {
  watchCloudVoice(); // keep checking if the backend starts after the page
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
});

// Offline shell. Only in a production build (a service worker in dev would hide code changes).
if ('serviceWorker' in navigator && import.meta.env && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
