// Coff'em web rehberi (/rehber/): uygulamaya gerek kalmadan tarif listesi + tarif sayfası.
// Veri ve yardımcılar uygulamayla ortak (src/content, src/features/guide/lib) — tek kaynak.
// Görünüm hash ile: "#" → liste, "#tarif/<id>" → tarif, "#ekipman/<e>" → filtreli liste.
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/inter';
import '@fontsource-variable/unbounded';
import './landing.css';
import './guide.css';
import { recipes, regions } from '../src/content';
import type { Equipment, Recipe } from '../src/content/types';
import { formatSeconds } from '../src/features/guide/lib/recipeMeta';
import { clampServings } from '../src/features/guide/lib/scale';
import {
  mountOrigin, originView, REGIONS_URL, regionDescription, regionPageView, regionsDescription, regionsTitle, regionTitle, regionUrl, unmountOrigin,
} from './origin';
import { listView, recipeDescription, recipeTitle, recipeUrl, recipeView, usedEquipment } from './guideViews';

const root = document.getElementById('guide-root')!;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ Yönlendirme */
const BASE_TITLE = document.title;
const BASE_DESC = document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';

function splitWords(scope: ParentNode) {
  if (reduceMotion) return;
  scope.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
    el.setAttribute('aria-label', el.textContent?.replace(/\s+/g, ' ').trim() ?? '');
    let n = 0;
    const wrap = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        for (const part of (node.textContent ?? '').split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(' '); continue; }
          const w = document.createElement('span');
          w.className = 'w';
          w.setAttribute('aria-hidden', 'true');
          const wi = document.createElement('span');
          wi.className = 'wi';
          wi.style.setProperty('--wi', String(n++));
          wi.textContent = part;
          w.append(wi);
          frag.append(w);
        }
        node.parentNode?.replaceChild(frag, node);
      } else [...node.childNodes].forEach(wrap);
    };
    [...el.childNodes].forEach(wrap);
  });
}

let currentRecipe: Recipe | null = null;
let servings = 1;

/* Kalıcı adresler (derlemede statik sayfa olarak da üretilir, bkz. prerender.ts):
 *   /rehber/tarif/<id>/  tarif · /rehber/bolgeler/  bölgeler · /rehber/bolge/<id>/  tek bölge */
const path = location.pathname;
const pathRecipeId = path.match(/^\/rehber\/tarif\/([^/]+)\/?$/)?.[1];
const pathRecipe = pathRecipeId ? recipes.find((x) => x.id === decodeURIComponent(pathRecipeId)) : undefined;
const pathRegionId = path.match(/^\/rehber\/bolge\/([^/]+)\/?$/)?.[1];
const pathRegion = pathRegionId ? regions.find((x) => x.id === decodeURIComponent(pathRegionId)) : undefined;
const onRegions = /^\/rehber\/bolgeler\/?$/.test(path);
if ((pathRecipeId && !pathRecipe) || (pathRegionId && !pathRegion)) location.replace('/rehber/');
const isStaticPage = Boolean(pathRecipe || pathRegion || onRegions);

function render(scrollTop = true) {
  // Statik sayfalar (bilgi, Günlük, kahve çeşitleri): içerik derlemede yazıldı; yalnızca belirme animasyonu.
  if (root.hasAttribute('data-static')) { observe(); return; }
  stopAllTimers();
  const h = decodeURIComponent(location.hash.slice(1));
  const desc = document.querySelector('meta[name="description"]');
  // Eski hash bağlantıları (#tarif/<id>, #bolgeler, #bolgeler/<id>) kalıcı adreslere taşınır.
  if (!isStaticPage) {
    if (h.startsWith('tarif/') && recipes.some((x) => x.id === h.slice(6))) { location.replace(recipeUrl({ id: h.slice(6) })); return; }
    if (h === 'bolgeler') { location.replace(REGIONS_URL); return; }
    if (h.startsWith('bolgeler/') && regions.some((x) => x.id === h.slice(9))) { location.replace(regionUrl({ id: h.slice(9) })); return; }
  }
  if (pathRecipe) {
    currentRecipe = pathRecipe;
    root.innerHTML = recipeView(pathRecipe, servings);
    document.title = recipeTitle(pathRecipe);
    desc?.setAttribute('content', recipeDescription(pathRecipe));
    setNav('rehber');
    splitWords(root);
    observe();
    return;
  }
  unmountOrigin();
  currentRecipe = null;
  if (pathRegion) {
    root.innerHTML = regionPageView(pathRegion);
    document.title = regionTitle(pathRegion);
    desc?.setAttribute('content', regionDescription(pathRegion));
    setNav('bolgeler');
    splitWords(root);
    observe();
    return;
  }
  if (onRegions) {
    root.innerHTML = originView();
    document.title = regionsTitle;
    desc?.setAttribute('content', regionsDescription());
    splitWords(root);
    mountOrigin(root);
    observe();
    const target = h.startsWith('bolge-') && document.getElementById(h);
    if (target) target.scrollIntoView({ block: 'start' });
    setNav('bolgeler');
    return;
  }
  setNav('rehber');
  currentRecipe = null;
  const eq = h.startsWith('ekipman/') ? (h.slice(8) as Equipment) : null;
  root.innerHTML = listView(eq && usedEquipment.includes(eq) ? eq : null);
  document.title = BASE_TITLE;
  desc?.setAttribute('content', BASE_DESC);
  splitWords(root);
  observe();
  if (scrollTop && !eq) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  if (eq) document.querySelector('.g-chips-wrap')?.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
}

function setNav(which: 'rehber' | 'bolgeler') {
  document.querySelectorAll<HTMLAnchorElement>('[data-nav]').forEach((a) => {
    const on = a.dataset.nav === which;
    a.classList.toggle('is-current', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

if (!isStaticPage) window.addEventListener('hashchange', () => render());

/* Kişi sayısı (yerinde yeniden çizer, kaydırma korunur) */
root.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-serv]');
  if (!b || !currentRecipe) return;
  servings = clampServings(servings + Number(b.dataset.serv));
  const y = window.scrollY;
  render(false);
  window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
});

/* Video: kapak görseline basınca YouTube (nocookie) yüklenir; öncesinde hiçbir istek gitmez. */
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-yt]');
  if (!b) return;
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.yt!)}?autoplay=1&rel=0`;
  f.title = b.dataset.ytTitle ?? 'Video';
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  f.className = 'g-video__frame';
  b.replaceWith(f);
});

/* ------------------------------------------------------------------ Zamanlayıcılar */
type T = { el: HTMLElement; total: number; left: number; end: number; raf: number; running: boolean };
const timers = new Map<HTMLElement, T>();

function paint(t: T) {
  t.el.querySelector<HTMLElement>('.g-timer__time')!.textContent = formatSeconds(Math.ceil(t.left / 1000));
  t.el.style.setProperty('--tp', String(1 - t.left / (t.total * 1000)));
  t.el.querySelector('.g-timer__icon')!.textContent = t.running ? '❚❚' : t.left <= 0 ? '✓' : '▶';
  t.el.classList.toggle('is-running', t.running);
  t.el.classList.toggle('is-done', t.left <= 0);
}

function beep() {
  try {
    navigator.vibrate?.([250, 120, 250]);
    const ctx = new AudioContext();
    [0, 0.25].forEach((d) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + d);
      o.stop(ctx.currentTime + d + 0.22);
    });
  } catch {
    /* ses yok */
  }
}

function tick(t: T) {
  t.left = Math.max(0, t.end - performance.now());
  if (t.left <= 0) {
    t.running = false;
    paint(t);
    beep();
    return;
  }
  paint(t);
  t.raf = requestAnimationFrame(() => tick(t));
}

function stopAllTimers() {
  timers.forEach((t) => cancelAnimationFrame(t.raf));
  timers.clear();
}

root.addEventListener('click', (e) => {
  const target = e.target as Element;
  const box = target.closest<HTMLElement>('.g-timer');
  if (!box) return;
  const total = Number(box.dataset.seconds);
  let t = timers.get(box);
  if (!t) {
    t = { el: box, total, left: total * 1000, end: 0, raf: 0, running: false };
    timers.set(box, t);
  }
  if (target.closest('.g-timer__reset')) {
    cancelAnimationFrame(t.raf);
    t.running = false;
    t.left = total * 1000;
    paint(t);
    return;
  }
  if (!target.closest('.g-timer__btn')) return;
  if (t.running) {
    cancelAnimationFrame(t.raf);
    t.running = false;
    paint(t);
  } else {
    if (t.left <= 0) t.left = total * 1000;
    t.running = true;
    t.end = performance.now() + t.left;
    tick(t);
  }
});

/* ------------------------------------------------------------------ Belirme + başlık + ilerleme */
let io: IntersectionObserver | null = null;
function observe() {
  if (reduceMotion || !('IntersectionObserver' in window)) return;
  io?.disconnect();
  io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add('is-in'); io!.unobserve(en.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
  root.querySelectorAll('.g-card, .g-step, .g-rules li, .g-term, .o-journey, .o-card, .o-explore').forEach((el) => io!.observe(el));
}

const header = document.querySelector<HTMLElement>('[data-header]');
const onScroll = () => {
  header?.classList.toggle('is-scrolled', window.scrollY > 8);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  document.documentElement.style.setProperty('--sp', String(max > 0 ? window.scrollY / max : 0));
};
window.addEventListener('scroll', onScroll, { passive: true });

render();
onScroll();

export {};
