import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { registerSW } from 'virtual:pwa-register';
// Espresso Noir: Instrument Serif (başlık, <em> italik) + Inter (gövde; rakamlar tabular-nums). Landing ile aynı.
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/inter';
import './styles/global.css';
import { router } from './routes';
import { startBackgroundSync } from './db/sync';
import { setLocalChangeListener } from './db/entries';
import { watchSystemTheme } from './lib/theme';

// Kapsam (/app/) vite.config.ts içindeki VitePWA scope ayarından gelir.
registerSW({ immediate: true });
watchSystemTheme();

// Offline-first: veri önce Dexie'ye yazılır, arka planda /api üzerinden Postgres'e senkronlanır.
const sync = startBackgroundSync();
setLocalChangeListener(sync.schedule);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
