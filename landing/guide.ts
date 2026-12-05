// Coff'em web rehberi (/rehber/): uygulamaya gerek kalmadan tarif listesi + tarif sayfası.
// Veri ve yardımcılar uygulamayla ortak (src/content, src/features/guide/lib) — tek kaynak.
// Görünüm hash ile: "#" → liste, "#tarif/<id>" → tarif, "#ekipman/<e>" → filtreli liste.
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/inter';
import '@fontsource-variable/unbounded';
import './landing.css';
import './guide.css';
import { glossary, recipes } from '../src/content';
import type { Equipment, Recipe } from '../src/content/types';
import { imageFor, type ImageKey } from '../src/content/images';
import { recipePhotos } from '../src/content/photos';
import { classifyStep } from '../src/art/brewStepClassify';
import {
  difficultyLabels, equipmentLabels, equipmentOrder, formatSeconds, grindLabels, longWaitLabel,
  recipeLongWait, showsGrind, splitStepText, stepActionLabels, tempLabel,
} from '../src/features/guide/lib/recipeMeta';
import { mountOrigin, originView, unmountOrigin } from './origin';
import { journeyIcon } from '../src/features/guide/lib/origin';
import { regions } from '../src/content';
import { clampServings, formatNum, MAX_SERVINGS, MIN_SERVINGS, scaleAmounts, scaleText } from '../src/features/guide/lib/scale';

const root = document.getElementById('guide-root')!;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const pad2 = (n: number) => String(n).padStart(2, '0');
const hero = (r: Recipe) => recipePhotos(r.id).hero ?? `/photos/recipes/${r.id}/hero.webp`;

function stepAction(r: Recipe, i: number): string {
  const s = r.steps[i];
  const raw = classifyStep(s.text, r.equipment);
  return raw === 'other' && !s.seconds && longWaitLabel(s.text) ? 'wait-long' : raw;
}
const stepPhoto = (r: Recipe, i: number) => recipePhotos(r.id).steps[i] ?? imageFor(`step:${stepAction(r, i)}` as ImageKey) ?? hero(r);

/** Son kelimeyi krema italik yapar (uygulamadaki HighlightLast gibi). */
function highlightLast(text: string): string {
  const m = text.match(/^(.*\s)?(\S+)$/s);
  if (!m) return esc(text);
  return `${esc(m[1] ?? '')}<em>${esc(m[2])}</em>`;
}


/* ------------------------------------------------------------------ Liste */
const usedEquipment = equipmentOrder.filter((e) => recipes.some((r) => r.equipment === e));

function listView(filter: Equipment | null): string {
  const list = filter ? recipes.filter((r) => r.equipment === filter) : recipes;
  const chip = (e: Equipment | null) => {
    const on = filter === e;
    const count = e ? recipes.filter((r) => r.equipment === e).length : recipes.length;
    return `<a class="g-chip${on ? ' is-on' : ''}" href="#${e ? `ekipman/${e}` : ''}" ${on ? 'aria-current="true"' : ''}>${e ? esc(equipmentLabels[e]) : 'Hepsi'}<small>${count}</small></a>`;
  };
  const card = (r: Recipe, i: number) => {
    const wait = recipeLongWait(r);
    return `<li class="g-card" style="--i:${i}">
      <a href="#tarif/${r.id}">
        <span class="g-card__photo"><img src="${hero(r)}" alt="" width="1000" height="1250" loading="${i < 4 ? 'eager' : 'lazy'}" decoding="async" /></span>
        <span class="g-card__eq cap">${esc(equipmentLabels[r.equipment])}</span>
        <span class="g-card__body">
          <span class="g-card__name serif">${esc(r.name)}</span>
          <span class="g-card__meta">${esc(wait ?? `${r.totalMinutes} dk`)} · ${difficultyLabels[r.difficulty]}</span>
        </span>
      </a>
    </li>`;
  };
  return `
  <section class="wrap g-hero">
    <p class="cap cap--accent">Coff'em rehberi · ${recipes.length} tarif</p>
    <h1 class="serif g-hero__title" data-split>Evde kahve <em>demleme rehberi</em></h1>
    <p class="g-hero__lead">Cezveden V60'a, moka pottan soğuk demlemeye. Her tarifte gramaj, su sıcaklığı, öğütme ve süreli adımlar — kişi sayısına göre kendini ayarlar.</p>
  </section>

  <div class="g-browse">
  <nav class="g-chips-wrap" aria-label="Ekipmana göre">
    <div class="wrap g-chips">${chip(null)}${usedEquipment.map(chip).join('')}</div>
  </nav>

  <section class="wrap g-list" aria-label="${filter ? esc(equipmentLabels[filter]) + ' tarifleri' : 'Bütün tarifler'}">
    <h2 class="sr-only">${filter ? esc(equipmentLabels[filter]) + ' tarifleri' : 'Bütün tarifler'}</h2>
    <ul class="g-grid" role="list">${list.map(card).join('')}</ul>
  </section>
  </div>

  <section class="wrap o-teaser">
    <a href="#bolgeler">
      <span class="o-teaser__art">${journeyIcon('kiraz')}</span>
      <span class="o-teaser__txt"><span class="cap cap--accent">[ Yeni ]</span><strong>Kahve nereden gelir?</strong><span>Kirazdan fincana yolculuk, kahve kuşağı haritası ve bölgelerin tat pusulası.</span></span>
      <span class="o-teaser__go" aria-hidden="true">→</span>
    </a>
  </section>

  <section class="g-basics" aria-labelledby="temel-h">
    <div class="wrap">
      <p class="cap cap--accent">Başlamadan önce</p>
      <h2 id="temel-h" class="serif g-h2">Dört <em>altın kural</em></h2>
      <ol class="g-rules" role="list">
        <li><span class="serif outline">01</span><h3 class="serif">Oran</h3><p>Filtre kahvede 1 gram kahveye ~16 ml su iyi bir başlangıç. Sert gelirse suyu artır, sulu gelirse azalt.</p></li>
        <li><span class="serif outline">02</span><h3 class="serif">Isı</h3><p>Kaynayan suyu 30 saniye beklet: ~93°C. Kaynar su kahveyi yakar, acılaştırır.</p></li>
        <li><span class="serif outline">03</span><h3 class="serif">Öğütme</h3><p>Demleme kısaldıkça öğütme incelir: espresso pudra gibi, French press kaba tuz gibi.</p></li>
        <li><span class="serif outline">04</span><h3 class="serif">Tazelik</h3><p>Çekirdeği demlemeden hemen önce öğüt, hava almayan kapta, güneşten uzak sakla.</p></li>
      </ol>
      <div class="g-grind" aria-label="Öğütme kalınlıkları">
        ${(['extra-fine', 'fine', 'medium-fine', 'medium', 'medium-coarse', 'coarse'] as const).map((g, i) => `
          <div class="g-grind__item"><span class="g-grind__dots" style="--n:${i}" aria-hidden="true"></span><span>${esc(grindLabels[g].replace(' öğütme', ''))}</span></div>`).join('')}
      </div>
    </div>
  </section>

  <section class="wrap g-glossary" aria-labelledby="sozluk-h">
    <p class="cap cap--accent">Kahve sözlüğü</p>
    <h2 id="sozluk-h" class="serif g-h2">Bilmen gereken <em>kelimeler</em></h2>
    <div class="g-terms">
      ${glossary.map((t) => `<details class="g-term"><summary><span class="serif">${esc(t.term)}</span><span aria-hidden="true">+</span></summary><p>${esc(t.definition)}</p></details>`).join('')}
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ Tarif */
let servings = 1;

function amountsRow(r: Recipe): string {
  const a = scaleAmounts(r, servings);
  const cell = (label: string, value: string, unit = '') => `<div><dt>${label}</dt><dd class="serif">${value}<small>${unit}</small></dd></div>`;
  return [
    cell('Kahve', formatNum(a.coffeeG), ' g'),
    a.shotG !== undefined ? cell('Shot', formatNum(a.shotG), ' g') : '',
    a.brewWaterMl !== undefined ? cell('Su', String(a.brewWaterMl), ' ml') : '',
    a.topUpMl !== undefined ? cell('Üstüne su', String(a.topUpMl), ' ml') : '',
    a.milkMl !== undefined ? cell('Süt', String(a.milkMl), ' ml') : '',
    cell('Isı', String(r.waterTempC), r.waterTempC <= 25 ? '°C · ' + esc(tempLabel(r.waterTempC).split('· ')[1] ?? '') : '°C'),
  ].join('');
}

function recipeView(r: Recipe): string {
  const idx = recipes.indexOf(r);
  const prev = recipes[(idx - 1 + recipes.length) % recipes.length];
  const next = recipes[(idx + 1) % recipes.length];
  const wait = recipeLongWait(r);
  const steps = r.steps.map((s, i) => {
    const { title, body } = splitStepText(scaleText(s.text, servings));
    const action = stepActionLabels[stepAction(r, i)] ?? '';
    const timer = s.seconds
      ? `<div class="g-timer" data-seconds="${s.seconds}">
          <button type="button" class="g-timer__btn" aria-label="${formatSeconds(s.seconds)} zamanlayıcıyı başlat">
            <svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="g-timer__track"/><circle cx="22" cy="22" r="19" class="g-timer__fill" pathLength="1"/></svg>
            <span class="g-timer__icon" aria-hidden="true">▶</span>
          </button>
          <span class="g-timer__time serif" role="timer">${formatSeconds(s.seconds)}</span>
          <button type="button" class="g-timer__reset" aria-label="Sıfırla">↺</button>
        </div>`
      : longWaitLabel(s.text) ? `<p class="g-step__wait cap">Bekleme · ${esc(longWaitLabel(s.text)!)}</p>` : '';
    return `<li class="g-step" style="--i:${i}">
      <figure class="g-step__photo"><img src="${stepPhoto(r, i)}" alt="" width="900" height="1125" loading="lazy" decoding="async" />
        <span class="g-step__num">${pad2(i + 1)}</span>${action ? `<span class="g-step__tag cap">${esc(action)}</span>` : ''}</figure>
      <div class="g-step__body">
        <h3 class="serif g-step__title">${highlightLast(title)}</h3>
        ${body ? `<p class="g-step__text">${esc(body)}</p>` : ''}
        ${timer}
      </div>
    </li>`;
  }).join('');

  return `
  <article class="g-recipe">
    <header class="g-rhero">
      <img class="g-rhero__img" src="${hero(r)}" alt="${esc(r.name)}" width="1000" height="1250" fetchpriority="high" decoding="async" />
      <div class="g-rhero__shade" aria-hidden="true"></div>
      <div class="wrap g-rhero__inner">
        <a class="g-back" href="#${r.equipment ? `ekipman/${r.equipment}` : ''}">← ${esc(equipmentLabels[r.equipment])} tarifleri</a>
        <p class="cap cap--accent">${esc(equipmentLabels[r.equipment])} · ${esc(wait ?? `${r.totalMinutes} dk`)} · ${difficultyLabels[r.difficulty]}</p>
        <h1 class="serif g-rhero__title" data-split>${highlightLast(r.name)}</h1>
        <p class="g-rhero__lead">${esc(r.summary)}</p>
      </div>
    </header>

    <section class="wrap g-specs" aria-label="Ölçüler">
      <div class="g-servings" role="group" aria-label="Kişi sayısı">
        <span class="cap">Kaç kişilik?</span>
        <div class="g-stepper">
          <button type="button" data-serv="-1" aria-label="Bir kişi azalt" ${servings <= MIN_SERVINGS ? 'disabled' : ''}>−</button>
          <output class="serif" aria-live="polite">${servings}</output>
          <button type="button" data-serv="1" aria-label="Bir kişi artır" ${servings >= MAX_SERVINGS ? 'disabled' : ''}>+</button>
        </div>
      </div>
      <dl class="g-amounts">${amountsRow(r)}</dl>
      ${showsGrind(r) ? `<p class="g-grindline"><span class="cap">Öğütme</span> ${esc(grindLabels[r.grind])}</p>` : ''}
    </section>

    <div class="wrap g-recipe__grid">
      <aside class="g-ingredients" aria-labelledby="malz-h">
        <h2 id="malz-h" class="cap cap--accent">Malzemeler</h2>
        <ul role="list">${r.ingredients.map((x) => `<li>${esc(scaleText(x, servings))}</li>`).join('')}</ul>
        ${r.tips?.length ? `<h2 class="cap cap--accent g-tips-h">İpuçları</h2><ul role="list" class="g-tips">${r.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      </aside>
      <section aria-labelledby="adim-h">
        <h2 id="adim-h" class="serif g-h2">Adım <em>adım</em></h2>
        <ol class="g-steps" role="list">${steps}</ol>
        <div class="g-done">
          <span class="serif">Afiyet <em>olsun.</em></span>
          <p>Bu tarifi günlüğüne kaydetmek, puanlamak ve sana göre öneriler almak istersen Coff'em uygulaması ücretsiz.</p>
          <a class="btn btn--outline" href="/app/rehber/tarif/${r.id}">Uygulamada aç</a>
        </div>
      </section>
    </div>

    <nav class="wrap g-pn" aria-label="Diğer tarifler">
      <a href="#tarif/${prev.id}" class="g-pn__item"><span class="cap">← Önceki</span><span class="serif">${esc(prev.name)}</span></a>
      <a href="#tarif/${next.id}" class="g-pn__item g-pn__item--next"><span class="cap">Sonraki →</span><span class="serif">${esc(next.name)}</span></a>
    </nav>
  </article>`;
}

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

function render(scrollTop = true) {
  stopAllTimers();
  const h = decodeURIComponent(location.hash.slice(1));
  const desc = document.querySelector('meta[name="description"]');
  unmountOrigin();
  if (h === 'bolgeler' || h.startsWith('bolgeler/')) {
    currentRecipe = null;
    root.innerHTML = originView();
    document.title = "Kahve nereden gelir? Bölgeler ve tat profilleri | Coff'em";
    desc?.setAttribute('content', `Kahve bir meyvedir: kirazdan fincana yolculuk ve ${regions.map((r) => r.name).join(', ')} kahvelerinin tat profilleri, notaları ve işleme yöntemleri.`);
    splitWords(root);
    mountOrigin(root);
    observe();
    const target = h.slice(9) && document.getElementById(`bolge-${h.slice(9)}`);
    if (target) target.scrollIntoView({ block: 'start' });
    else if (scrollTop) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setNav('bolgeler');
    return;
  }
  setNav('rehber');
  if (h.startsWith('tarif/')) {
    const r = recipes.find((x) => x.id === h.slice(6));
    if (r) {
      if (currentRecipe?.id !== r.id) servings = 1;
      currentRecipe = r;
      root.innerHTML = recipeView(r);
      document.title = `${r.name} nasıl yapılır? Adım adım tarif | Coff'em`;
      desc?.setAttribute('content', `${r.name}: ${r.summary} ${r.coffeeGrams} g kahve, ${r.waterMl} ml su, ${r.waterTempC}°C. Adım adım tarif.`);
      splitWords(root);
      observe();
      if (scrollTop) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
  }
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

window.addEventListener('hashchange', () => render());

/* Kişi sayısı (yerinde yeniden çizer, kaydırma korunur) */
root.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-serv]');
  if (!b || !currentRecipe) return;
  servings = clampServings(servings + Number(b.dataset.serv));
  const y = window.scrollY;
  render(false);
  window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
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
