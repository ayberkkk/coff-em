// Derleme sonrası (vite.config.ts → prerenderGuide): rehberi taranabilir statik HTML'e çevirir.
//   - /rehber/                 → liste içeriği hazır gelir
//   - /rehber/tarif/<id>/      → her tarif için ayrı sayfa: başlık, açıklama, canonical, OG,
//                                schema.org Recipe + BreadcrumbList
//   - /sitemap.xml             → ana sayfa, rehber ve bütün tarifler
// Tarayıcıda guide.ts aynı görünümleri (guideViews.ts) çizer; içerik birebir aynıdır.
import { recipes, regions } from '../src/content';
import { contentDates, latestDate } from '../src/content/dates';
import type { Recipe, Region } from '../src/content/types';
import { equipmentLabels } from '../src/features/guide/lib/recipeMeta';
import { esc, hero, listView, recipeDescription, recipeTitle, recipeUrl, recipeView } from './guideViews';
import {
  originView, REGIONS_URL, regionDescription, regionImage, regionPageView, regionsDescription, regionsTitle, regionTitle, regionUrl,
} from './origin';
import {
  ABOUT_URL, aboutDescription, aboutTitle, aboutView, INFO_UPDATED, PRIVACY_URL, privacyDescription, privacyTitle, privacyView,
} from './infoPages';
import {
  articleCover, articleModified, articleTitle, readMinutes, wordCount, articleUrl, articleView, JOURNAL_FEED, JOURNAL_URL, journalDescription, journalTitle,
  journalView, VARIETIES_URL, varietiesDescription, varietiesTitle, varietiesView,
} from './journal';
import { videoLd } from './video';
import { articles } from '../src/content/articles';
import { articleVideo, recipeVideo } from '../src/content/videos';
import { drinks } from '../src/content';

export const SITE = 'https://coffem.wutify.com';

/** Ana sayfadaki @graph'taki yayıncı (index.html); bütün sayfalar aynı varlığa bağlanır. */
const ORG = { '@type': 'Organization', '@id': `${SITE}/#wutify`, name: 'wutify', url: 'https://wutify.com/' };
const SITE_REF = { '@id': `${SITE}/#site` };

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
  const d = contentDates(r.id);
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Recipe',
      name: r.name,
      description: r.summary,
      image: [image],
      author: ORG,
      publisher: ORG,
      datePublished: d.published,
      dateModified: d.modified,
      totalTime: `PT${r.totalMinutes}M`,
      recipeYield: '1 kişilik',
      recipeCategory: 'İçecek',
      keywords: [r.name, equipmentLabels[r.equipment], 'evde kahve', 'kahve tarifi'].join(', '),
      recipeIngredient: r.ingredients,
      recipeInstructions: r.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s.text })),
      url,
      inLanguage: 'tr',
      isPartOf: SITE_REF,
      ...(recipeVideo(r.id) ? { video: videoLd(recipeVideo(r.id)!, r.summary) } : {}),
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

const itemList = (items: [string, string][]) => ({
  '@type': 'ItemList',
  numberOfItems: items.length,
  itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, url })),
});

const crumbs = (items: [string, string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
});

/** Menüde hangi bağlantı seçili görünsün (data-nav); null = hiçbiri. Statik sayfalarda guide.ts çizmez. */
function withNav(template: string, which: string | null, isStatic = false): string {
  let html = template.replace(
    /<a class="site-nav__link(?: is-current)?" href="([^"]*)"(?: aria-current="page")? data-nav="([^"]+)">/g,
    (_m, href: string, nav: string) => nav === which
      ? `<a class="site-nav__link is-current" href="${href}" aria-current="page" data-nav="${nav}">`
      : `<a class="site-nav__link" href="${href}" data-nav="${nav}">`,
  );
  if (isStatic) html = html.replace('<div id="guide-root"', '<div id="guide-root" data-static');
  return html;
}

/** Şablondan sayfa: başlık, açıklama, canonical, OG ve JSON-LD değişir, #guide-root doldurulur. */
function page(template: string, o: { title: string; description: string; url: string; image?: string; ogTitle: string; ld: unknown[]; content: string }): string {
  let html = template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(o.title)}</title>`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${o.url}$2`);
  html = setMeta(html, 'name', 'description', o.description);
  html = setMeta(html, 'property', 'og:type', 'article');
  html = setMeta(html, 'property', 'og:title', o.ogTitle);
  html = setMeta(html, 'property', 'og:description', o.description);
  html = setMeta(html, 'property', 'og:url', o.url);
  if (o.image) html = setMeta(html, 'property', 'og:image', o.image);
  html = html.replace('</head>', `    ${o.ld.map(jsonLd).join('\n    ')}\n  </head>`);
  return fillRoot(html, o.content);
}

function regionLd(r: Region, url: string, image?: string) {
  const d = contentDates(r.id);
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: `${r.name} kahvesi`,
      description: regionDescription(r),
      image: [image ?? `${SITE}/og.png`],
      author: ORG,
      publisher: ORG,
      datePublished: d.published,
      dateModified: d.modified,
      inLanguage: 'tr',
      isPartOf: SITE_REF,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      about: { '@type': 'Place', name: r.name },
    },
    crumbs([["Coff'em", `${SITE}/`], ['Rehber', `${SITE}/rehber/`], ['Kahve bölgeleri', `${SITE}${REGIONS_URL}`], [r.name, url]]),
  ];
}

export interface Page {
  /** dist içindeki yol, örn. rehber/tarif/v60/index.html */
  file: string;
  html: string;
}

/** `template`: derlenmiş dist/rehber/index.html. */
export function buildGuidePages(template: string): Page[] {
  const hubUrl = `${SITE}/rehber/`;
  const hubLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${hubUrl}#page`,
      url: hubUrl,
      name: 'Evde kahve demleme rehberi',
      inLanguage: 'tr',
      isPartOf: SITE_REF,
      publisher: ORG,
      mainEntity: itemList(recipes.map((r) => [r.name, `${SITE}${recipeUrl(r)}`])),
    },
    crumbs([["Coff'em", `${SITE}/`], ['Rehber', hubUrl]]),
  ];
  const hub = template.replace('</head>', `    ${hubLd.map(jsonLd).join('\n    ')}\n  </head>`);
  const pages: Page[] = [{ file: 'rehber/index.html', html: fillRoot(hub, listView(null)) }];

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

  const regionsUrl = `${SITE}${REGIONS_URL}`;
  pages.push({
    file: 'rehber/bolgeler/index.html',
    html: page(template, {
      title: regionsTitle, description: regionsDescription(), url: regionsUrl, ogTitle: 'Kahve nereden gelir? Bölgeler ve tat profilleri',
      ld: [
        { '@context': 'https://schema.org', ...itemList(regions.map((r) => [`${r.name} kahvesi`, `${SITE}${regionUrl(r)}`])), name: 'Kahve bölgeleri' },
        crumbs([["Coff'em", `${SITE}/`], ['Rehber', `${SITE}/rehber/`], ['Kahve bölgeleri', regionsUrl]]),
      ],
      content: originView(),
    }),
  });
  for (const r of regions) {
    const url = `${SITE}${regionUrl(r)}`;
    const img = regionImage(r);
    const image = img ? `${SITE}${img}` : undefined;
    pages.push({
      file: `rehber/bolge/${r.id}/index.html`,
      html: page(template, {
        title: regionTitle(r), description: regionDescription(r), url, image, ogTitle: `${r.name} kahvesi — tat profili ve notalar`,
        ld: regionLd(r, url, image), content: regionPageView(r),
      }),
    });
  }

  // Bilgi sayfaları: menüde "Rehber" seçili görünmesin, guide.ts içerik çizmesin.
  const infoTemplate = withNav(template, null, true);
  const info: [string, string, string, string, string, () => string][] = [
    [ABOUT_URL, aboutTitle, aboutDescription, "Coff'em hakkında", 'AboutPage', aboutView],
    [PRIVACY_URL, privacyTitle, privacyDescription, "Coff'em gizlilik", 'WebPage', privacyView],
  ];
  for (const [path, title, description, name, type, view] of info) {
    const url = `${SITE}${path}`;
    pages.push({
      file: `${path.slice(1)}index.html`,
      html: page(infoTemplate, {
        title, description, url, ogTitle: name,
        ld: [
          {
            '@context': 'https://schema.org', '@type': type, '@id': `${url}#page`, url, name, description,
            inLanguage: 'tr', isPartOf: SITE_REF, publisher: ORG, dateModified: INFO_UPDATED,
            ...(type === 'AboutPage' ? { about: ORG } : {}),
          },
          crumbs([["Coff'em", `${SITE}/`], [name, url]]),
        ],
        content: view(),
      }).replace('<meta property="og:type" content="article"', '<meta property="og:type" content="website"'),
    });
  }

  // Kahve çeşitleri: tek kapsamlı sayfa (her içecek bir bölüm, #<id> ile bağlanır).
  const varietiesUrl = `${SITE}${VARIETIES_URL}`;
  pages.push({
    file: `${VARIETIES_URL.slice(1)}index.html`,
    html: page(withNav(template, 'cesitler', true), {
      title: varietiesTitle, description: varietiesDescription, url: varietiesUrl, ogTitle: 'Kahve çeşitleri: tadı, kafeini ve tarifi',
      ld: [
        {
          '@context': 'https://schema.org', '@type': 'Article', '@id': `${varietiesUrl}#page`, headline: 'Kahve çeşitleri',
          description: varietiesDescription, image: [`${SITE}/og.png`], author: ORG, publisher: ORG,
          datePublished: JOURNAL_START, dateModified: JOURNAL_START, inLanguage: 'tr', isPartOf: SITE_REF,
          mainEntityOfPage: { '@type': 'WebPage', '@id': varietiesUrl },
        },
        { '@context': 'https://schema.org', ...itemList(drinks.map((d) => [d.name, `${varietiesUrl}#${d.id}`])), name: 'Kahve çeşitleri' },
        crumbs([["Coff'em", `${SITE}/`], ['Rehber', `${SITE}/rehber/`], ['Kahve çeşitleri', varietiesUrl]]),
      ],
      content: varietiesView(),
    }),
  });

  // Kahve Günlüğü: liste, yazılar, RSS.
  const journalTpl = withNav(template, 'gunluk', true).replace(
    '</head>', `    <link rel="alternate" type="application/rss+xml" title="Coff'em Kahve Günlüğü" href="${JOURNAL_FEED}" />\n  </head>`);
  const journalUrl = `${SITE}${JOURNAL_URL}`;
  pages.push({
    file: `${JOURNAL_URL.slice(1)}index.html`,
    html: page(journalTpl, {
      title: journalTitle, description: journalDescription, url: journalUrl, ogTitle: "Coff'em Kahve Günlüğü",
      ld: [
        {
          '@context': 'https://schema.org', '@type': 'Blog', '@id': `${journalUrl}#blog`, url: journalUrl, name: "Coff'em Kahve Günlüğü",
          description: journalDescription, inLanguage: 'tr', isPartOf: SITE_REF, publisher: ORG,
          blogPost: articles.map((a) => ({ '@type': 'BlogPosting', headline: a.title, url: `${SITE}${articleUrl(a)}`, datePublished: a.published })),
        },
        crumbs([["Coff'em", `${SITE}/`], ['Kahve Günlüğü', journalUrl]]),
      ],
      content: journalView(),
    }).replace('<meta property="og:type" content="article"', '<meta property="og:type" content="website"'),
  });
  for (const a of articles) {
    const url = `${SITE}${articleUrl(a)}`;
    const image = `${SITE}${articleCover(a)}`;
    const v = articleVideo(a.slug);
    pages.push({
      file: `${articleUrl(a).slice(1)}index.html`,
      html: page(journalTpl, {
        title: articleTitle(a), description: a.description, url, image, ogTitle: a.title,
        ld: [
          {
            '@context': 'https://schema.org', '@type': 'BlogPosting', '@id': `${url}#post`, headline: a.title, description: a.description,
            image: [image], author: ORG, publisher: ORG, datePublished: a.published, dateModified: articleModified(a),
            inLanguage: 'tr', isPartOf: { '@id': `${journalUrl}#blog` }, mainEntityOfPage: { '@type': 'WebPage', '@id': url },
            wordCount: wordCount(a), articleSection: 'Kahve Günlüğü',
            // 'Recipe' değil: Google bunları eksik tarif sayar (image yok → zengin sonuç HATASI). Tarifin kendisi kendi sayfasında.
            mentions: a.recipeIds.map((id) => ({ '@type': 'WebPage', name: recipes.find((r) => r.id === id)?.name, url: `${SITE}/rehber/tarif/${id}/` })),
            ...(v ? { video: videoLd(v, a.description) } : {}),
          },
          crumbs([["Coff'em", `${SITE}/`], ['Kahve Günlüğü', journalUrl], [a.title, url]]),
        ],
        content: articleView(a),
      }),
    });
  }
  pages.push({ file: `${JOURNAL_FEED.slice(1)}`, html: buildJournalFeed() });
  return pages;
}

/** İlk yayın; Günlük ve çeşitler sayfası için. */
const JOURNAL_START = '2026-12-08';

const xmlEsc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const rfc822 = (iso: string) => new Date(`${iso}T09:00:00+03:00`).toUTCString();

/** /gunluk/rss.xml */
function buildJournalFeed(): string {
  const latest = articles.reduce((m, a) => (articleModified(a) > m ? articleModified(a) : m), JOURNAL_START);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Coff'em Kahve Günlüğü</title>
    <link>${SITE}${JOURNAL_URL}</link>
    <atom:link href="${SITE}${JOURNAL_FEED}" rel="self" type="application/rss+xml" />
    <description>${xmlEsc(journalDescription)}</description>
    <language>tr</language>
    <lastBuildDate>${rfc822(latest)}</lastBuildDate>
${articles.map((a) => `    <item>
      <title>${xmlEsc(a.title)}</title>
      <link>${SITE}${articleUrl(a)}</link>
      <guid isPermaLink="true">${SITE}${articleUrl(a)}</guid>
      <pubDate>${rfc822(a.published)}</pubDate>
      <description>${xmlEsc(a.description)}</description>
    </item>`).join('\n')}
  </channel>
</rss>
`;
}

/** Ana sayfadaki "Kahve Günlüğü" kartları (dist/index.html'deki <!--gunluk-kartlar--> yerine). */
export function homeJournalCards(): string {
  return articles.slice(0, 4).map((a, i) => `
            <li class="pick reveal" data-tilt style="--i: ${i}"><a href="${articleUrl(a)}">
              <span class="pick__photo"><img src="${articleCover(a)}" alt="" loading="lazy" width="1000" height="1250" /><span class="pick__tag">[ Günlük ]</span></span>
              <span class="pick__name">${esc(a.title)}</span><span class="pick__sum">${esc(a.lead)}</span>
              <span class="pick__row"><span class="pick__meta">${readMinutes(a)} dk okuma</span><span class="pick__btn">Oku</span></span></a></li>`).join('');
}

/** Sitemap: lastmod içeriğin gerçek tarihidir (src/content/dates.ts), derleme tarihi değil. */
export function buildSitemap(): string {
  const allIds = [...recipes.map((r) => r.id), ...regions.map((r) => r.id)];
  const urls: { path: string; lastmod: string; images: string[] }[] = [
    { path: '/', lastmod: latestDate(allIds), images: [] },
    { path: '/rehber/', lastmod: latestDate(recipes.map((r) => r.id)), images: [] },
    ...recipes.map((r) => ({ path: recipeUrl(r), lastmod: contentDates(r.id).modified, images: [hero(r)] })),
    { path: REGIONS_URL, lastmod: latestDate(regions.map((r) => r.id)), images: [] },
    ...regions.map((r) => {
      const img = regionImage(r);
      return { path: regionUrl(r), lastmod: contentDates(r.id).modified, images: img ? [img] : [] };
    }),
    { path: VARIETIES_URL, lastmod: JOURNAL_START, images: [] },
    { path: JOURNAL_URL, lastmod: articles.reduce((m, a) => (articleModified(a) > m ? articleModified(a) : m), JOURNAL_START), images: [] },
    ...articles.map((a) => ({ path: articleUrl(a), lastmod: articleModified(a), images: [articleCover(a)] })),
    { path: ABOUT_URL, lastmod: INFO_UPDATED, images: [] },
    { path: PRIVACY_URL, lastmod: INFO_UPDATED, images: [] },
  ];
  const entry = (u: (typeof urls)[number]) =>
    `  <url><loc>${SITE}${u.path}</loc><lastmod>${u.lastmod}</lastmod>${u.images
      .map((src) => `<image:image><image:loc>${SITE}${src}</image:loc></image:image>`).join('')}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(entry).join('\n')}
</urlset>
`;
}

/** /llms.txt: yapay zekâ ajanları için sitenin kısa, düz metin haritası (sitemap ile aynı kaynaktan). */
export function buildLlmsTxt(): string {
  const line = (name: string, path: string, note: string) => `- [${name}](${SITE}${path}): ${note}`;
  return `# Coff'em

> Türkçe evde kahve rehberi: ${recipes.length} tarif adım adım (gramaj, su sıcaklığı, öğütme, süreli adımlar) ve ${regions.length} kahve bölgesinin tat profili. Ücretsiz, reklamsız; yapan: wutify.

## Rehber

${line('Evde kahve demleme rehberi', '/rehber/', 'bütün tarifler, temel kurallar (oran, ısı, öğütme, tazelik) ve kahve sözlüğü')}
${line('Kahve nereden gelir?', REGIONS_URL, 'kirazdan fincana yolculuk ve bölgelerin tat profilleri')}

${line('Kahve çeşitleri', VARIETIES_URL, `${drinks.length} kahvenin tadı, gövdesi, yaklaşık kafeini ve evde nasıl yapıldığı`)}

## Kahve Günlüğü

${line('Kahve Günlüğü', JOURNAL_URL, 'evde kahve üzerine yazılar')}
${articles.map((a) => line(a.title, articleUrl(a), a.description)).join('\n')}

## Tarifler

${recipes.map((r) => line(r.name, recipeUrl(r), `${equipmentLabels[r.equipment]}, ~${r.totalMinutes} dk. ${r.summary}`)).join('\n')}

## Kahve bölgeleri

${regions.map((r) => line(`${r.name} kahvesi`, regionUrl(r), `${r.continent}. ${r.summary}`)).join('\n')}

## Hakkında

${line("Coff'em hakkında", ABOUT_URL, 'ne yapıyoruz, tarifler nasıl hazırlanıyor, kim yapıyor')}
${line('Gizlilik', PRIVACY_URL, 'hangi veriyi tutuyoruz ve nasıl sildirilir (analitik, reklam ve çerez yok)')}

## Uygulama

- [Coff'em uygulaması](${SITE}/app/): kişisel öneri, demleme modu ve kahve günlüğü (JavaScript gerektirir, giriş isteğe bağlı)
`;
}
