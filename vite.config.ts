/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'node:path';

/** Dev/preview: /app/* altındaki derin linkleri app/index.html'e yönlendir (nginx'teki SPA fallback'in karşılığı). */
function appSpaFallback(): Plugin {
  const rewrite = (req: { url?: string }) => {
    const url = req.url ?? '';
    const path = url.split('?')[0];
    if ((path === '/app' || path.startsWith('/app/')) && !path.includes('.', path.lastIndexOf('/'))) {
      req.url = '/app/index.html';
    }
  };
  return {
    name: 'coffem-app-spa-fallback',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => { rewrite(req); next(); });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => { rewrite(req); next(); });
    },
  };
}

export default defineConfig({
  plugins: [
    appSpaFallback(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null, // kaydı src/main.tsx içinde, /app/ kapsamıyla yapıyoruz
      scope: '/app/',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/app/',
        name: "Coff'em — cebindeki kişisel kahveci",
        short_name: "Coff'em",
        description: 'Bugün ne içsen? Kahveni seç, evde yap, puanla.',
        lang: 'tr',
        start_url: '/app/',
        scope: '/app/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0F0D0B',
        theme_color: '#0F0D0B',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webp}'],
        // Tarif fotoğrafları precache'e girmez (PWA kurulumunu şişirmesin); görüldükçe önbelleğe alınır.
        // Fontlar: yalnızca latin + latin-ext (Türkçe) önbelleğe; diğer alt kümeler unicode-range ile gerekirse ağdan.
        globIgnores: ['**/*vietnamese*', '**/*cyrillic*', '**/*greek*', 'photos/**', '**/photos/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/photos/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'coffem-photos',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
        navigateFallback: '/app/index.html',
        navigateFallbackAllowlist: [/^\/app(\/|$)/],
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: {
    // docker compose'daki API (127.0.0.1:8787)
    proxy: { '/api': 'http://127.0.0.1:8787' },
  },
  preview: {
    proxy: { '/api': 'http://127.0.0.1:8787' },
  },
  build: {
    rollupOptions: {
      input: {
        landing: resolve(import.meta.dirname, 'index.html'),
        app: resolve(import.meta.dirname, 'app/index.html'),
        rehber: resolve(import.meta.dirname, 'rehber/index.html'),
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
