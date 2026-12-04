import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource-variable/dm-sans';
import '@fontsource/source-code-pro/500.css';
import '@fontsource/source-code-pro/600.css';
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
