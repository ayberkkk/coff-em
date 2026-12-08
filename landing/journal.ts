// Kahve Günlüğü (/gunluk/), yazı sayfaları (/gunluk/<slug>/), kahve çeşitleri (/rehber/kahve-cesitleri/)
// ve video kutusu. Hepsi derlemede statik yazılır (prerender.ts); tarayıcıda guide.ts yalnızca video
// oynatma tıklamasını dinler.
import { drinks, recipes } from '../src/content';
import { articles, type Article, type ArticleBlock } from '../src/content/articles';
import type { Drink, Recipe } from '../src/content/types';
import { articleVideo } from '../src/content/videos';
import { equipmentLabels, equipmentOrder, grindLabels } from '../src/features/guide/lib/recipeMeta';
import { esc, hero, recipeUrl } from './guideViews';
import { videoView } from './video';

export const JOURNAL_URL = '/gunluk/';
export const JOURNAL_FEED = '/gunluk/rss.xml';
export const VARIETIES_URL = '/rehber/kahve-cesitleri/';
export const articleUrl = (a: Pick<Article, 'slug'>) => `${JOURNAL_URL}${a.slug}/`;

export const journalTitle = "Kahve Günlüğü: evde kahve üzerine yazılar | Coff'em";
export const journalDescription =
  'Kafein, öğütme, saklama ve makinesiz kahve: evde daha iyi kahve yapmak için kısa, uygulanabilir yazılar. Coff\'em Kahve Günlüğü.';
export const articleTitle = (a: Article) => `${a.seoTitle} | Coff'em`;

export const varietiesTitle = `Kahve çeşitleri: ${drinks.length} kahvenin tadı, kafeini ve tarifi | Coff'em`;
export const varietiesDescription =
  `Türk kahvesinden flat white'a ${drinks.length} kahve çeşidi: her birinin tadı, gövdesi, sütlü olup olmadığı, yaklaşık kafein miktarı ve evde nasıl yapıldığı.`;

const recipeById = new Map(recipes.map((r) => [r.id, r]));
const byId = (id: string) => {
  const r = recipeById.get(id);
  if (!r) throw new Error(`journal: bilinmeyen tarif id'si "${id}"`);
  return r;
};

export const articleCover = (a: Article) => hero(byId(a.coverRecipe));
export const articleModified = (a: Article) => (a.updated && a.updated > a.published ? a.updated : a.published);

/** Yazının kelime sayısı (tablolar hariç). */
export function wordCount(a: Article): number {
  const text = a.blocks.map((b) => ('p' in b ? b.p : 'h2' in b ? b.h2 : 'ul' in b ? b.ul.join(' ') : '')).join(' ');
  return text.split(/\s+/).filter(Boolean).length;
}

/** Okuma süresi (dakika): Türkçe için dakikada ~170 kelime; tablo başına +1 dk. */
export function readMinutes(a: Article): number {
  const tables = a.blocks.filter((b) => 'table' in b).length;
  return Math.max(2, Math.round(wordCount(a) / 170) + tables);
}

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const trDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

/** Paragraf içi biçim: önce kaçış, sonra [metin](/yol) ve **kalın**. Yalnızca site içi ve https bağlantıları. */
export function inline(text: string): string {
  return esc(text)
    .replace(/\[([^\]]+)\]\(((?:\/|https:\/\/)[^)\s]*)\)/g, (_m, t: string, u: string) =>
      u.startsWith('/') ? `<a href="${u}">${t}</a>` : `<a href="${u}" rel="noopener">${t}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

/* ------------------------------------------------------------------ Tablolar */
export function caffeineTable(): string {
  const rows = [...drinks].sort((a, b) => b.caffeineMg - a.caffeineMg || a.name.localeCompare(b.name, 'tr'));
  return `<div class="g-table-wrap"><table class="g-table">
    <caption class="sr-only">İçeceklere göre yaklaşık kafein miktarı (bir porsiyon)</caption>
    <thead><tr><th scope="col">İçecek</th><th scope="col">Kafein (yaklaşık)</th><th scope="col">Sütlü</th></tr></thead>
    <tbody>${rows.map((d) => `<tr><th scope="row"><a href="${VARIETIES_URL}#${d.id}">${esc(d.name)}</a></th><td>${d.caffeineMg ? `${d.caffeineMg} mg` : 'Kafeinsiz'}</td><td>${d.hasMilk ? 'Evet' : 'Hayır'}</td></tr>`).join('')}</tbody>
  </table></div>`;
}

const grindLooks: Record<string, string> = {
  'extra-fine': 'un gibi, parmaklar arasında pudra',
  fine: 'pudra şekerinden biraz iri',
  'medium-fine': 'sofra tuzu',
  medium: 'kum',
  'medium-coarse': 'iri kum',
  coarse: 'iri deniz tuzu',
};

export function grindTable(): string {
  const rows = equipmentOrder.filter((e) => e !== 'none').map((e) => {
    const rs = recipes.filter((r) => r.equipment === e);
    const grinds = [...new Set(rs.map((r) => r.grind))];
    const main = rs[0];
    return `<tr><th scope="row">${main ? `<a href="${recipeUrl(main)}">${esc(equipmentLabels[e])}</a>` : esc(equipmentLabels[e])}</th>`
      + `<td>${grinds.map((g) => esc(grindLabels[g])).join(', ')}</td><td>${grinds.map((g) => esc(grindLooks[g] ?? '')).join(' / ')}</td></tr>`;
  }).filter(Boolean);
  return `<div class="g-table-wrap"><table class="g-table">
    <caption class="sr-only">Demleme yöntemine göre öğütme kalınlığı</caption>
    <thead><tr><th scope="col">Yöntem</th><th scope="col">Öğütme</th><th scope="col">Neye benzer?</th></tr></thead>
    <tbody>${rows.join('')}</tbody>
  </table></div>`;
}

const fmtRatio = (coffee: number, water: number) => `1:${String(Math.round((water / coffee) * 10) / 10).replace('.', ',')}`;

/** Temel demleme yöntemleri: tarif verisindeki gram/ml'den oran. */
export function ratioTable(): string {
  const ids = ['espresso', 'turk-kahvesi', 'moka-pot', 'soguk-demleme', 'aeropress', 'french-press', 'v60', 'tencerede-kahve'];
  const rows = ids.map(byId).map((r) => `<tr><th scope="row"><a href="${recipeUrl(r)}">${esc(r.name)}</a></th>`
    + `<td>${r.coffeeGrams} g</td><td>${r.waterMl} ${r.equipment === 'espresso' ? 'g' : 'ml'}</td><td><strong>${fmtRatio(r.coffeeGrams, r.waterMl)}</strong></td>`
    + `<td>${r.waterTempC >= 80 ? `${r.waterTempC}°C` : r.waterTempC <= 25 && r.equipment !== 'cezve' ? 'Oda sıcaklığı / soğuk' : 'Soğuk su, kısık ateş'}</td></tr>`);
  return `<div class="g-table-wrap"><table class="g-table">
    <caption class="sr-only">Demleme yöntemine göre kahve-su oranı</caption>
    <thead><tr><th scope="col">Yöntem</th><th scope="col">Kahve</th><th scope="col">Su</th><th scope="col">Oran</th><th scope="col">Su ısısı</th></tr></thead>
    <tbody>${rows.join('')}</tbody>
  </table></div>`;
}

/** Sütlü espresso içecekleri: kahve ve süt miktarı. */
export function milkTable(): string {
  const ids = ['flat-white', 'cappuccino', 'latte', 'mocha', 'cafe-au-lait'];
  const rows = ids.map(byId).map((r) => `<tr><th scope="row"><a href="${recipeUrl(r)}">${esc(r.name)}</a></th>`
    + `<td>${r.equipment === 'espresso' ? `Çift shot (${r.waterMl} g)` : `${esc(equipmentLabels[r.equipment])} (${r.waterMl} ml)`}</td><td>${r.milkMl ?? 0} ml</td></tr>`);
  return `<div class="g-table-wrap"><table class="g-table">
    <caption class="sr-only">Sütlü kahvelerde kahve ve süt miktarı</caption>
    <thead><tr><th scope="col">İçecek</th><th scope="col">Kahve</th><th scope="col">Süt</th></tr></thead>
    <tbody>${rows.join('')}</tbody>
  </table></div>`;
}

function block(b: ArticleBlock): string {
  if ('h2' in b) return `<h2 class="serif g-h2">${inline(b.h2)}</h2>`;
  if ('p' in b) return `<p>${inline(b.p)}</p>`;
  if ('ul' in b) return `<ul>${b.ul.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>`;
  return { caffeine: caffeineTable, grind: grindTable, ratio: ratioTable, milk: milkTable }[b.table]();
}

/* ------------------------------------------------------------------ Sayfalar */
const recipeCard = (r: Recipe, i: number) => `<li class="g-card" style="--i:${i}">
      <a href="${recipeUrl(r)}">
        <span class="g-card__photo"><img src="${hero(r)}" alt="" width="1000" height="1250" loading="lazy" decoding="async" /></span>
        <span class="g-card__eq cap">${esc(equipmentLabels[r.equipment])}</span>
        <span class="g-card__body"><span class="g-card__name serif">${esc(r.name)}</span><span class="g-card__meta">${r.totalMinutes} dk</span></span>
      </a>
    </li>`;

const articleCard = (a: Article, i: number) => `<li class="g-card g-card--post" style="--i:${i}">
      <a href="${articleUrl(a)}">
        <span class="g-card__photo"><img src="${articleCover(a)}" alt="" width="1000" height="1250" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async" /></span>
        <span class="g-card__eq cap">${trDate(a.published)} · ${readMinutes(a)} dk okuma</span>
        <span class="g-card__body"><span class="g-card__name serif">${esc(a.title)}</span><span class="g-card__meta">${esc(a.lead)}</span></span>
      </a>
    </li>`;

export function journalView(): string {
  return `
  <section class="wrap g-hero">
    <p class="cap cap--accent">Coff'em · ${articles.length} yazı</p>
    <h1 class="serif g-hero__title">Kahve <em>günlüğü</em></h1>
    <p class="g-hero__lead">Tarif kartlarına sığmayanlar: kafein, öğütme, saklama ve evde daha iyi bir fincan için bilmen gerekenler.</p>
  </section>
  <section class="wrap g-list" aria-labelledby="yazilar-h">
    <h2 id="yazilar-h" class="sr-only">Bütün yazılar</h2>
    <ul class="g-grid g-grid--posts" role="list">${articles.map(articleCard).join('')}</ul>
    <p class="g-feed"><a href="${JOURNAL_FEED}">RSS ile takip et</a></p>
  </section>`;
}

export function articleView(a: Article): string {
  const modified = articleModified(a);
  const more = articles.filter((x) => x.slug !== a.slug).slice(0, 3);
  return `
  <article class="g-article">
    <header class="g-rhero">
      <img class="g-rhero__img" src="${articleCover(a)}" alt="${esc(byId(a.coverRecipe).name)}" width="1000" height="1250" fetchpriority="high" decoding="async" />
      <div class="g-rhero__shade" aria-hidden="true"></div>
      <div class="wrap g-rhero__inner">
        <a class="g-back" href="${JOURNAL_URL}">← Kahve Günlüğü</a>
        <p class="cap cap--accent"><time datetime="${a.published}">${trDate(a.published)}</time>${modified !== a.published ? ` · güncellendi <time datetime="${modified}">${trDate(modified)}</time>` : ''} · ${readMinutes(a)} dk okuma</p>
        <h1 class="serif g-rhero__title">${esc(a.title)}</h1>
        <p class="g-rhero__lead">${esc(a.lead)}</p>
      </div>
    </header>
    ${videoView(articleVideo(a.slug), articleCover(a))}
    <div class="wrap g-prose g-prose--article">${a.blocks.map(block).join('\n')}</div>
    <section class="wrap g-list g-list--tight" aria-labelledby="dene-h">
      <h2 id="dene-h" class="cap cap--accent">Bu yazıyla dene</h2>
      <ul class="g-grid" role="list">${a.recipeIds.map(byId).map(recipeCard).join('')}</ul>
    </section>
    ${more.length ? `<nav class="wrap g-related" aria-labelledby="diger-h">
      <h2 id="diger-h" class="cap cap--accent">Günlükten</h2>
      <ul class="g-related__list" role="list">${more.map((x) => `<li><a href="${articleUrl(x)}"><span class="serif">${esc(x.title)}</span><span class="cap">${readMinutes(x)} dk okuma</span></a></li>`).join('')}</ul>
    </nav>` : ''}
  </article>`;
}

/* ------------------------------------------------------------------ Kahve çeşitleri */
const scale = (n: number) => `${'●'.repeat(n)}${'○'.repeat(5 - n)}`;
const tasteRow = (label: string, n: number) =>
  `<div><dt>${label}</dt><dd><span aria-hidden="true">${scale(n)}</span><span class="sr-only">5 üzerinden ${n}</span></dd></div>`;

function drinkView(d: Drink): string {
  const rs = d.recipeIds.map((id) => recipeById.get(id)).filter((r): r is Recipe => Boolean(r));
  return `<section class="g-drink" id="${d.id}" aria-labelledby="${d.id}-h">
      <h3 id="${d.id}-h" class="serif g-drink__name">${esc(d.name)}</h3>
      <p class="g-drink__meta cap">${d.caffeineMg ? `~${d.caffeineMg} mg kafein` : 'Kafeinsiz'} · ${d.hasMilk ? 'Sütlü' : 'Sütsüz'} · Sertlik ${d.strength}/5</p>
      <p>${esc(d.description)}</p>
      <dl class="g-drink__taste">${tasteRow('Asidite', d.profile.acidity)}${tasteRow('Gövde', d.profile.body)}${tasteRow('Tatlılık', d.profile.sweetness)}${tasteRow('Acılık', d.profile.bitterness)}</dl>
      ${rs.length ? `<p class="g-drink__how"><span class="cap">Nasıl yapılır?</span> ${rs.map((r) => `<a href="${recipeUrl(r)}">${esc(r.name)}</a>`).join(', ')}</p>` : ''}
    </section>`;
}

export function varietiesView(): string {
  const plain = drinks.filter((d) => !d.hasMilk);
  const milk = drinks.filter((d) => d.hasMilk);
  return `
  <section class="wrap g-hero">
    <p class="cap cap--accent">Coff'em rehberi · ${drinks.length} kahve</p>
    <h1 class="serif g-hero__title">Kahve <em>çeşitleri</em></h1>
    <p class="g-hero__lead">Hangi kahve nedir, tadı nasıldır, içinde ne kadar kafein vardır? Sade ve sütlü ${drinks.length} kahve, tat profilleri ve evde yapılış tarifleriyle.</p>
  </section>
  <div class="wrap g-prose g-varieties">
    <p>Kahve çeşitleri iki şeyle ayrılır: <strong>nasıl demlendiği</strong> (cezvede, filtreden, basınçla) ve <strong>neyle buluştuğu</strong> (süt, köpük, buz, şeker). Latte, cappuccino ve flat white'ın üçü de espresso ve sütten oluşur; <a href="${JOURNAL_URL}latte-cappuccino-flat-white-farki/">farkı süt ile köpüğün oranı yapar</a>. Türk kahvesi ise telvesiyle birlikte pişirilen, dünyada başka benzeri az bir yöntemdir. Kafein miktarlarını tek tabloda görmek istersen <a href="${JOURNAL_URL}kahvede-kafein-miktari/">kafein yazısına</a> bak.</p>
    <nav class="g-toc" aria-label="Kahveler"><ul>${drinks.map((d) => `<li><a href="#${d.id}">${esc(d.name)}</a></li>`).join('')}</ul></nav>
    <h2 class="serif g-h2">Sade <em>kahveler</em></h2>
    <div class="g-drinks">${plain.map(drinkView).join('')}</div>
    <h2 class="serif g-h2">Sütlü <em>kahveler</em></h2>
    <div class="g-drinks">${milk.map(drinkView).join('')}</div>
    <p>Tat değerleri 1-5 arası, tipik bir fincan içindir; çekirdeğe ve kavruma göre değişir. Çekirdeğin geldiği yerin tada etkisi için <a href="/rehber/bolgeler/">kahve bölgelerine</a> bak.</p>
  </div>`;
}
