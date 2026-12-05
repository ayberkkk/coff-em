// Derleme sonrası (vite.config.ts → prerenderGuide): rehberi taranabilir statik HTML'e çevirir.
//   - /rehber/                 → liste içeriği hazır gelir
//   - /rehber/tarif/<id>/      → her tarif için ayrı sayfa: başlık, açıklama, canonical, OG,
//                                schema.org Recipe + BreadcrumbList
//   - /sitemap.xml             → ana sayfa, rehber ve bütün tarifler
// Tarayıcıda guide.ts aynı görünümleri (guideViews.ts) çizer; içerik birebir aynıdır.
import { recipes } from '../src/content';
import type { Recipe } from '../src/content/types';
import { equipmentLabels } from '../src/features/guide/lib/recipeMeta';
import { esc, hero, listView, recipeDescription, recipeTitle, recipeUrl, recipeView } from './guideViews';

export const SITE = 'https://coffem.wutify.com';

const jsonLd = (data: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

function setMeta(html: string, attr: 'name' | 'property', key: string, value: string): string {
  const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
  if (!re.test(html)) throw new Error(`prerender: <meta ${attr}="${key}"> şablonda yok`);
  return html.replace(re, `$1${esc(value)}$2`);
}

const ROOT_RE = /(<div id="guide-root"[^>]*>)[\s\S]*?(<\/div>\s*<\/main>)/;

function fillRoot(html: string, content: string): string {
  if (!ROOT_RE.test(html)) throw new Error('prerender: #guide-root şablonda yok');
  return html.replace(ROOT_RE, (_m, open: string, close: string) => `${open}${content}\n      ${close}`);
}

function recipeLd(r: Recipe, url: string, image: string) {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Recipe',
      name: r.name,
      description: r.summary,
      image: [image],
      author: { '@type': 'Organization', name: "Coff'em", url: SITE },
      totalTime: `PT${r.totalMinutes}M`,
      recipeYield: '1 kişilik',
      recipeCategory: 'İçecek',
      keywords: [r.name, equipmentLabels[r.equipment], 'evde kahve', 'kahve tarifi'].join(', '),
      recipeIngredient: r.ingredients,
      recipeInstructions: r.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s.text })),
      url,
      inLanguage: 'tr',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: "Coff'em", item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Rehber', item: `${SITE}/rehber/` },
        { '@type': 'ListItem', position: 3, name: r.name, item: url },
      ],
    },
  ];
}

export interface Page {
  /** dist içindeki yol, örn. rehber/tarif/v60/index.html */
  file: string;
  html: string;
}

/** `template`: derlenmiş dist/rehber/index.html. */
export function buildGuidePages(template: string): Page[] {
  const pages: Page[] = [{ file: 'rehber/index.html', html: fillRoot(template, listView(null)) }];

  for (const r of recipes) {
    const url = `${SITE}${recipeUrl(r)}`;
    const image = `${SITE}${hero(r)}`;
    let html = template
      .replace(/<title>[^<]*<\/title>/, `<title>${esc(recipeTitle(r))}</title>`)
      .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`);
    html = setMeta(html, 'name', 'description', recipeDescription(r));
    html = setMeta(html, 'property', 'og:type', 'article');
    html = setMeta(html, 'property', 'og:title', `${r.name} — adım adım tarif`);
    html = setMeta(html, 'property', 'og:description', r.summary);
    html = setMeta(html, 'property', 'og:url', url);
    html = setMeta(html, 'property', 'og:image', image);
    html = html.replace('</head>', `    ${recipeLd(r, url, image).map(jsonLd).join('\n    ')}\n  </head>`);
    html = fillRoot(html, recipeView(r));
    pages.push({ file: `rehber/tarif/${r.id}/index.html`, html });
  }
  return pages;
}

export function buildSitemap(lastmod: string): string {
  const urls: [string, string][] = [
    ['/', '1.0'],
    ['/rehber/', '0.9'],
    ...recipes.map((r): [string, string] => [recipeUrl(r), '0.8']),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([p, pr]) => `  <url><loc>${SITE}${p}</loc><lastmod>${lastmod}</lastmod><priority>${pr}</priority></url>`).join('\n')}
</urlset>
`;
}
