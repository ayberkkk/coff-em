// Web rehberi: "Kahve nereden gelir?" (#bolgeler). Uygulamadaki Bölgeler sekmesinin vanilla eşi;
// veri, harita geometrisi, ikonlar ve animasyonlar ortak (src/content, src/art/regionGeo, lib/origin, origin.css).
import '../src/features/guide/origin.css';
import { regions } from '../src/content';
import type { Region } from '../src/content/types';
import { imageFor, type ImageKey } from '../src/content/images';
import { mountWorldMap, type WorldMapHandle } from '../src/art/worldMap';
import {
  noteIconSvg, journey, journeyIcon, lerpPoints, miniCard, pointsAttr, processInfo, radarPoints, tasteAxes,
} from '../src/features/guide/lib/origin';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = 40;

/** Kalıcı (taranabilir) adresler. */
export const REGIONS_URL = '/rehber/bolgeler/';
export const regionUrl = (r: Pick<Region, 'id'>) => `/rehber/bolge/${r.id}/`;
export const regionsTitle = "Kahve nereden gelir? Bölgeler ve tat profilleri | Coff'em";
export const regionsDescription = () =>
  `Kahve bir meyvedir: kirazdan fincana yolculuk ve ${regions.map((r) => r.name).join(', ')} kahvelerinin tat profilleri, notaları ve işleme yöntemleri.`;
export const regionTitle = (r: Region) => `${r.name} kahvesi: tat profili, notalar ve işleme | Coff'em`;
export const regionDescription = (r: Region) => {
  const d = `${r.name} kahvesi (${r.continent}): ${r.summary} Tat notaları: ${r.typicalNotes.join(', ')}.`;
  return d.length > 300 ? `${d.slice(0, 297)}…` : d;
};
export const regionImage = (r: Region) => imageFor(`region:${r.id}` as ImageKey);

/** Tek bölge sayfası (/rehber/bolge/<id>/). */
export function regionPageView(r: Region): string {
  const i = regions.indexOf(r);
  const prev = regions[(i - 1 + regions.length) % regions.length];
  const next = regions[(i + 1) % regions.length];
  const same = regions.filter((x) => x.continent === r.continent && x.id !== r.id);
  return `
  <section class="wrap g-hero o-hero">
    <p class="cap cap--accent"><a href="/rehber/">Rehber</a> · <a href="${REGIONS_URL}">Kahve bölgeleri</a> · ${esc(r.continent)}</p>
    <h1 class="serif g-hero__title" data-split>${esc(r.name)} <em>kahvesi</em></h1>
    <p class="g-hero__lead">${esc(r.summary)}</p>
  </section>
  <section class="wrap o-cards o-cards--one" aria-label="${esc(r.name)}">
    <div class="o-cards__grid">${regionCard(r, 0, false)}</div>
  </section>
  ${same.length ? `<section class="wrap o-related" aria-labelledby="ayni-h">
    <h2 id="ayni-h" class="cap cap--accent">${esc(r.continent)} · diğer bölgeler</h2>
    <ul class="o-related__list" role="list">${same.map((x) => `<li><a href="${regionUrl(x)}">${esc(x.name)}</a></li>`).join('')}</ul>
  </section>` : ''}
  <nav class="wrap g-pn" aria-label="Diğer bölgeler">
    <a href="${regionUrl(prev)}" class="g-pn__item"><span class="cap">← Önceki</span><span class="serif">${esc(prev.name)}</span></a>
    <a href="${regionUrl(next)}" class="g-pn__item g-pn__item--next"><span class="cap">Sonraki →</span><span class="serif">${esc(next.name)}</span></a>
  </nav>`;
}

/* ---------- Radar ---------- */
function radarSvg(r: Region): string {
  const lab: [number, number, string][] = [[0, -R - 7, 'middle'], [R + 5, 2, 'start'], [0, R + 11, 'middle'], [-R - 5, 2, 'end']];
  const pts = radarPoints(r.profile, R);
  return `<svg viewBox="-75 -55 150 112" class="o-radar" role="img" aria-label="Tat profili">
    ${[1, 2, 3, 4, 5].map((l) => `<polygon class="o-radar__grid" points="${pointsAttr(radarPoints({ acidity: l, body: l, sweetness: l, bitterness: l }, R))}" />`).join('')}
    <path class="o-radar__axis" d="M0 ${-R}V${R}M${-R} 0H${R}" />
    <polygon class="o-radar__shape" data-shape points="${pointsAttr(pts)}" />
    ${pts.map(([x, y]) => `<circle class="o-radar__dot" data-dot cx="${x}" cy="${y}" r="2.2" />`).join('')}
    ${tasteAxes.map((a, i) => `<text class="o-radar__label" x="${lab[i][0]}" y="${lab[i][1]}" text-anchor="${lab[i][2]}">${a.label}</text>`).join('')}
  </svg>`;
}

const notes = (r: Region) => r.typicalNotes.map((n, i) => `<li class="o-note" style="--i:${i}"><b aria-hidden="true">${noteIconSvg(n)}</b>${esc(n)}</li>`).join('');
const radarLabel = (r: Region) => `Tat profili: ${tasteAxes.map((a) => `${a.label} ${r.profile[a.key]}/5`).join(', ')}`;

function compassText(r: Region): string {
  return `<div class="o-swap">
    <p class="cap">${esc(r.continent)}</p>
    <h3 class="o-compass__name">${esc(r.name)}</h3>
    <p class="o-compass__sum">${esc(r.summary)}</p>
  </div>`;
}

/* ---------- Kart ---------- */
export function regionCard(r: Region, i: number, withLink = true): string {
  const img = imageFor(`region:${r.id}` as ImageKey);
  return `<article class="o-card" id="bolge-${r.id}" tabindex="-1" style="--i:${i % 2}">
    ${img ? `<span class="o-card__photo"><img src="${img}" alt="${esc(r.name)}: kahve bölgesinden bir görüntü" ${withLink ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async" width="1200" height="675" /></span>` : ''}
    <div class="o-card__body">
      <p class="cap cap--accent">Menşe · ${esc(r.continent)}</p>
      ${withLink ? `<h3 class="o-card__name">${esc(r.name)}</h3>
      <p class="o-card__sum">${esc(r.summary)}</p>` : `<p class="o-card__name" aria-hidden="true">${esc(r.name)}</p>`}
      <p class="cap">Tat notaları</p>
      <ul class="o-notes" role="list">${notes(r)}</ul>
      <dl class="o-bars">${tasteAxes.map(({ key, label }, k) => {
        const v = Math.max(0, Math.min(5, Math.round(r.profile[key])));
        return `<dt>${label}</dt><dd class="o-bar" role="img" aria-label="${label}: ${v}/5"><i style="--v:${v / 5};--i:${k}"></i></dd><dd class="o-val" aria-hidden="true">${v}/5</dd>`;
      }).join('')}</dl>
      <p class="cap">Nasıl işlenir?</p>
      <ul class="o-proc" role="list">${r.processes.map((p) => `<li><b>${esc(p)}</b>${processInfo[p] ? `<span>${esc(processInfo[p])}</span>` : ''}</li>`).join('')}</ul>
      ${r.funFact ? `<aside class="o-fact"><p class="cap cap--accent">Biliyor muydun?</p><p>${esc(r.funFact)}</p></aside>` : ''}
      ${withLink ? `<a class="o-card__link" href="${regionUrl(r)}">${esc(r.name)} sayfası →</a>` : ''}
    </div>
  </article>`;
}

/* ---------- Görünüm ---------- */
export function unmountOrigin() { mounted?.abort(); mounted = null; }

export function originView(): string {
  const first = regions[0];
  return `
  <section class="wrap g-hero o-hero">
    <p class="cap cap--accent"><a href="/rehber/">Rehber</a> · Kahve bölgeleri</p>
    <h1 class="serif g-hero__title" data-split>Kahve nereden <em>gelir?</em></h1>
    <p class="g-hero__lead">Kahve bir meyvenin çekirdeği. Hangi topraktan geldiği, nasıl işlendiği ve kavrulduğu fincandaki tadı belirler. Haritada bir bölge seç, yolculuğunu ve tadını gör.</p>
  </section>

  <section class="wrap o-journey" aria-labelledby="yolculuk-h">
    <p class="cap cap--accent">[ Kahve nedir? ]</p>
    <h2 id="yolculuk-h" class="serif g-h2" data-split>Kirazdan <em>fincana</em></h2>
    <ol class="o-journey__list" role="list">
      ${journey.map((s, i) => `<li class="o-stop" style="--i:${i}">
        <span class="o-stop__art">${journeyIcon(s.id)}</span>
        <span class="cap">${esc(s.kicker)}</span>
        <h3 class="o-stop__title">${esc(s.title)}</h3>
        <p>${esc(s.body)}</p>
      </li>`).join('')}
    </ol>
  </section>

  <section class="o-explore" aria-labelledby="harita-h">
    <div class="wrap o-explore__head">
      <div>
        <p class="cap">[ ${regions.length} kahve ülkesi ]</p>
        <h2 id="harita-h" class="o-explore__title" data-split>Dünyayı <em class="serif">gez</em></h2>
      </div>
      <p class="o-explore__lead">Kahve yalnızca dönenceler arasındaki sıcak kuşakta yetişir. Haritayı sürükle, yakınlaştır, renkli bir ülkeye dokun: kahvesinin tadını ve fincanına uzanan yolu gör.</p>
    </div>
    <div class="o-stage">
      <div class="o-wm" data-wm></div>
      <div class="o-compass" aria-live="polite">
        <p class="cap cap--accent">Tat pusulası</p>
        <div data-compass-text>${compassText(first)}</div>
        <div class="o-compass__radar" data-radar aria-label="${esc(radarLabel(first))}">${radarSvg(first)}</div>
        <p class="cap">Fincanda ne hissedersin?</p>
        <ul class="o-notes is-live" role="list" data-notes>${notes(first)}</ul>
        <a class="o-compass__more" data-more href="${regionUrl(first)}">${esc(first.name)} hakkında daha fazlası ↓</a>
      </div>
    </div>
    <div class="wrap o-chipgroups" role="tablist" aria-label="Bölge seç">
      ${[...new Set(regions.map((r) => r.continent))].map((c) => `<div class="o-chipgroup"><p class="cap">${esc(c)}</p><div class="o-chips">
        ${regions.filter((r) => r.continent === c).map((r) => `<button type="button" role="tab" class="o-chip${r.id === first.id ? ' is-on' : ''}" data-region="${r.id}" aria-selected="${r.id === first.id}">${esc(r.name)}</button>`).join('')}
      </div></div>`).join('')}
    </div>
  </section>

  <section class="wrap o-cards" aria-labelledby="bolgeler-h">
    <p class="cap cap--accent">[ ${regions.length} bölge ]</p>
    <h2 id="bolgeler-h" class="serif g-h2" data-split>Bölge bölge <em>kahve</em></h2>
    <div class="o-cards__grid">${regions.map((r, i) => regionCard(r, i)).join('')}</div>
  </section>`;
}

/** Görünüm DOM'a basıldıktan sonra etkileşimi bağlar. */
let mounted: AbortController | null = null;
export function mountOrigin(root: HTMLElement) {
  mounted?.abort();
  mounted = new AbortController();
  const opts = { signal: mounted.signal };
  let selected = regions[0].id;
  let cur = radarPoints(regions[0].profile, R);
  let raf = 0;

  const morph = (to: [number, number][]) => {
    cancelAnimationFrame(raf);
    const shape = root.querySelector<SVGPolygonElement>('[data-shape]');
    const dots = [...root.querySelectorAll<SVGCircleElement>('[data-dot]')];
    const draw = (p: [number, number][]) => {
      shape?.setAttribute('points', pointsAttr(p));
      dots.forEach((d, i) => { d.setAttribute('cx', p[i][0].toFixed(2)); d.setAttribute('cy', p[i][1].toFixed(2)); });
    };
    if (reduceMotion()) { cur = to; draw(to); return; }
    const from = cur;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / 650);
      cur = lerpPoints(from, to, 1 - Math.pow(1 - t, 3));
      draw(cur);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  const select = (id: string, fromChip?: HTMLElement, fromMap = false) => {
    const r = regions.find((x) => x.id === id);
    if (!r || id === selected) return;
    selected = id;
    if (!fromMap) map?.select(id, true);
    root.querySelectorAll<HTMLButtonElement>('.o-chip').forEach((c) => {
      const on = c.dataset.region === id;
      c.classList.toggle('is-on', on);
      c.setAttribute('aria-selected', String(on));
    });
    root.querySelector('[data-compass-text]')!.innerHTML = compassText(r);
    root.querySelector('[data-notes]')!.innerHTML = notes(r);
    root.querySelector('[data-radar]')?.setAttribute('aria-label', radarLabel(r));
    const more = root.querySelector<HTMLAnchorElement>('[data-more]')!;
    more.textContent = `${r.name} hakkında daha fazlası ↓`;
    more.href = regionUrl(r);
    morph(radarPoints(r.profile, R));
    fromChip?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
  };

  root.addEventListener('click', (e) => {
    const t = e.target as Element;
    const cm = t.closest<HTMLElement>('[data-card-more]');
    const more = t.closest<HTMLAnchorElement>('[data-more]');
    if (more || cm) {
      e.preventDefault();
      const card = document.getElementById(`bolge-${cm?.dataset.cardMore ?? selected}`);
      card?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
      card?.focus({ preventScroll: true });
      return;
    }
    const el = t.closest<HTMLElement>('.o-chip[data-region]');
    if (el) select(el.dataset.region!, el.classList.contains('o-chip') ? el : undefined);
  }, opts);
  let map: WorldMapHandle | null = null;
  const host = root.querySelector<HTMLElement>('[data-wm]');
  if (host) {
    const signal = mounted!.signal;
    void mountWorldMap(host, {
      regions, selected, onSelect: (id) => select(id, undefined, true),
      card: (id) => { const r = regions.find((x) => x.id === id); return r ? miniCard(r) : ''; },
      insetRight: () => {
        const c = root.querySelector<HTMLElement>('.o-stage .o-compass');
        return c && getComputedStyle(c).position === 'absolute' ? c.offsetWidth + 20 : 0;
      },
    }).then((m) => {
      if (signal.aborted) m.destroy(); else { map = m; signal.addEventListener('abort', () => m.destroy()); }
    });
  }
}
