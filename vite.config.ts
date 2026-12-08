/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { dirname, resolve } from 'node:path';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

/** Dev/preview: /app/* altındaki derin linkleri app/index.html'e yönlendir (nginx'teki SPA fallback'in karşılığı). */
function appSpaFallback(): Plugin {
  const rewrite = (req: { url?: string }) => {
    const url = req.url ?? '';
    const path = url.split('?')[0];
    if ((path === '/app' || path.startsWith('/app/')) && !path.includes('.', path.lastIndexOf('/'))) {
      req.url = '/app/index.html';
    } else if (/^\/rehber\/(tarif\/[^/.]+|bolge\/[^/.]+|bolgeler)\/?$/.test(path)) {
      // derlemede bunlar statik sayfa; geliştirmede rehber kabuğu aynı görünümü çizer
      req.url = '/rehber/index.html';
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

/**
 * Derleme sonrası: rehberi ve her tarifi statik HTML olarak yazar, sitemap.xml üretir
 * (landing/prerender.ts). Arama motorları JS çalıştırmadan içeriği görür.
 */
function prerenderGuide(): Plugin {
  let outDir = '';
  let root = '';
  return {
    name: 'coffem-prerender-guide',
    apply: 'build',
    configResolved(c) {
      root = c.root;
      outDir = resolve(c.root, c.build.outDir);
    },
    async closeBundle() {
      const { createServer } = await import('vite');
      const server = await createServer({
        root,
        configFile: false,
        logLevel: 'error',
        appType: 'custom',
        server: { middlewareMode: true, hmr: false, ws: false },
        optimizeDeps: { noDiscovery: true, include: [] },
      });
      try {
        const mod = (await server.ssrLoadModule('/landing/prerender.ts')) as {
          // landing/prerender.ts (DOM tipleri kullanan modüllere bağlı; burada yalnızca imza)
          buildGuidePages(template: string): { file: string; html: string }[];
          buildSitemap(): string;
          buildLlmsTxt(): string;
          homeJournalCards(): string;
        };
        const template = await readFile(resolve(outDir, 'rehber/index.html'), 'utf8');
        const pages = mod.buildGuidePages(template);
        for (const p of pages) {
          const file = resolve(outDir, p.file);
          await mkdir(dirname(file), { recursive: true });
          await writeFile(file, p.html);
        }
        await writeFile(resolve(outDir, 'sitemap.xml'), mod.buildSitemap());
        await writeFile(resolve(outDir, 'llms.txt'), mod.buildLlmsTxt());
        const homeFile = resolve(outDir, 'index.html');
        const home = await readFile(homeFile, 'utf8');
        if (!home.includes('<!--gunluk-kartlar-->')) throw new Error('prerender: index.html içinde <!--gunluk-kartlar--> yok');
        await writeFile(homeFile, home.replace('<!--gunluk-kartlar-->', mod.homeJournalCards()));
        this.info?.(`prerender: ${pages.length} rehber sayfası + sitemap.xml + llms.txt`);
        await checkCspHashes(outDir, resolve(root, 'deploy/nginx.conf'), (m) => this.warn(m));
      } finally {
        await server.close();
      }
    },
  };
}

/** Satır içi <script>'lerin hash'i deploy/nginx.conf'taki CSP'de yoksa uyarır (CSP bunları engellerdi). */
async function checkCspHashes(outDir: string, nginxConf: string, warn: (m: string) => void) {
  const conf = await readFile(nginxConf, 'utf8').catch(() => '');
  const missing = new Map<string, string>();
  const files = (await readdir(outDir, { recursive: true })).filter((f) => f.endsWith('.html'));
  for (const f of files) {
    const html = await readFile(resolve(outDir, f), 'utf8');
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)) {
      // Tarayıcı, hash'i HTML ayrıştırıldıktan sonraki metinden alır: CRLF → LF.
      const body = m[1].replace(/\r\n?/g, '\n');
      if (!body.trim()) continue;
      const h = `sha256-${createHash('sha256').update(body).digest('base64')}`;
      if (!conf.includes(`'${h}'`)) missing.set(h, f);
    }
  }
  for (const [h, f] of missing) warn(`CSP: ${f} içindeki satır içi betiğin hash'i deploy/nginx.conf'ta yok: '${h}'`);
}

export default defineConfig({
  plugins: [
    appSpaFallback(),
    prerenderGuide(),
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
        globIgnores: ['rehber/tarif/**', 'rehber/bolge/**', 'rehber/bolgeler/**', '**/*vietnamese*', '**/*cyrillic*', '**/*greek*', 'photos/**', '**/photos/**'],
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
