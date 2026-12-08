// Rehber görünümleri: saf HTML üreten fonksiyonlar. Hem tarayıcıda (guide.ts) hem derleme
// sırasında (prerender.ts → statik /rehber/tarif/<id>/ sayfaları) kullanılır; DOM'a dokunmaz.
import { glossary, recipes } from '../src/content';
import type { Equipment, Recipe } from '../src/content/types';
import { imageFor, type ImageKey } from '../src/content/images';
import { recipePhotos } from '../src/content/photos';
import { recipeNotes } from '../src/content/recipeNotes';
import { recipeVideo } from '../src/content/videos';
import { videoView } from './video';
import { articles } from '../src/content/articles';
import { drinksForRecipe } from '../src/content';
import { articleUrl, JOURNAL_URL, VARIETIES_URL } from './journal';
import { classifyStep } from '../src/art/brewStepClassify';
import {
  difficultyLabels, equipmentLabels, equipmentOrder, formatSeconds, grindLabels, longWaitLabel,
  recipeLongWait, showsGrind, splitStepText, stepActionLabels, tempLabel,
} from '../src/features/guide/lib/recipeMeta';
import { journeyIcon } from '../src/features/guide/lib/origin';
import { formatNum, MAX_SERVINGS, MIN_SERVINGS, scaleAmounts, scaleText } from '../src/features/guide/lib/scale';

/** Tarifin kalıcı (taranabilir) adresi. */
export const recipeUrl = (r: Pick<Recipe, 'id'>) => `/rehber/tarif/${r.id}/`;

/** Adı ekipman olan tariflerde "French Press nasıl yapılır?" tuhaf; aranan ifadeyi kullan. */
const seoTitles: Record<string, string> = {
  'turk-kahvesi': 'Türk kahvesi nasıl yapılır? Bol köpüklü tarif',
  v60: 'V60 tarifi: filtre kahve nasıl demlenir?',
  aeropress: 'AeroPress tarifi: adım adım kahve demleme',
  'french-press': 'French press kahve nasıl yapılır?',
  'moka-pot': 'Moka pot ile kahve nasıl yapılır?',
  espresso: 'Espresso nasıl yapılır? Double shot tarifi',
  'soguk-demleme': 'Cold brew (soğuk demleme) nasıl yapılır?',
  'hazir-kahve': 'Hazır kahve nasıl yapılır? Doğru oran ve ısı',
};
const SUFFIX = " | Coff'em";
const baseName = (r: Recipe) => r.name.replace(/\s*\([^)]*\)/g, '');
export const recipeTitle = (r: Recipe) => {
  if (seoTitles[r.id]) return seoTitles[r.id] + SUFFIX;
  const long = `${baseName(r)} nasıl yapılır? Adım adım tarif`;
  return (long.length + SUFFIX.length <= 60 ? long : `${baseName(r)} nasıl yapılır?`) + SUFFIX;
};
/** Sayılar yalnızca sıcak demleme yöntemlerinde anlamlı (cezve/soğuk/buzlu tariflerde ısı ve "su" yanıltıcı). */
const showsRatio = (r: Recipe) => ['v60', 'frenchpress', 'aeropress'].includes(r.equipment) && r.waterTempC >= 85 && !r.milkMl;
export const recipeDescription = (r: Recipe) => {
  const how = r.equipment === 'none' ? 'Ekipmansız' : `${equipmentLabels[r.equipment]} ile`;
  const nums = showsRatio(r) ? ` ${r.coffeeGrams} g kahve, ${r.waterMl} ml su, ${r.waterTempC}°C.` : '';
  return `${r.name}: ${r.summary}${nums} ${how}, ~${r.totalMinutes} dakikada; malzemeler ve süreli adımlar.`;
};

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const pad2 = (n: number) => String(n).padStart(2, '0');
export const hero = (r: Recipe) => recipePhotos(r.id).hero ?? `/photos/recipes/${r.id}/hero.webp`;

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
export const usedEquipment = equipmentOrder.filter((e) => recipes.some((r) => r.equipment === e));

export function listView(filter: Equipment | null): string {
  const list = filter ? recipes.filter((r) => r.equipment === filter) : recipes;
  const chip = (e: Equipment | null) => {
    const on = filter === e;
    const count = e ? recipes.filter((r) => r.equipment === e).length : recipes.length;
    return `<a class="g-chip${on ? ' is-on' : ''}" href="#${e ? `ekipman/${e}` : ''}" ${on ? 'aria-current="true"' : ''}>${e ? esc(equipmentLabels[e]) : 'Hepsi'}<small>${count}</small></a>`;
  };
  const card = (r: Recipe, i: number) => {
    const wait = recipeLongWait(r);
    return `<li class="g-card" style="--i:${i}">
      <a href="${recipeUrl(r)}">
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
    <a href="/rehber/bolgeler/">
      <span class="o-teaser__art">${journeyIcon('kiraz')}</span>
      <span class="o-teaser__txt"><span class="cap cap--accent">[ Yeni ]</span><strong>Kahve nereden gelir?</strong><span>Kirazdan fincana yolculuk, kahve kuşağı haritası ve bölgelerin tat pusulası.</span></span>
      <span class="o-teaser__go" aria-hidden="true">→</span>
    </a>
    <a href="${VARIETIES_URL}">
      <span class="o-teaser__art">${journeyIcon('fincan')}</span>
      <span class="o-teaser__txt"><span class="cap cap--accent">[ Yeni ]</span><strong>Kahve çeşitleri</strong><span>Latte, cappuccino, flat white, cold brew… Hangi kahve nedir, tadı nasıldır, ne kadar kafein içerir?</span></span>
      <span class="o-teaser__go" aria-hidden="true">→</span>
    </a>
  </section>

  <section class="g-basics" aria-labelledby="temel-h">
    <div class="wrap">
      <p class="cap cap--accent">Başlamadan önce</p>
      <h2 id="temel-h" class="serif g-h2">Dört <em>altın kural</em></h2>
      <ol class="g-rules" role="list">
        <li><span class="serif outline">01</span><h3 class="serif">Oran</h3><p>Filtre kahvede 1 gram kahveye ~16 ml su iyi bir başlangıç. Sert gelirse suyu artır, sulu gelirse azalt.</p><a class="g-rules__more" href="${JOURNAL_URL}kahve-demleme-oranlari/">Bütün oranlar →</a></li>
        <li><span class="serif outline">02</span><h3 class="serif">Isı</h3><p>Kaynayan suyu 30 saniye beklet: ~93°C. Kaynar su kahveyi yakar, acılaştırır.</p></li>
        <li><span class="serif outline">03</span><h3 class="serif">Öğütme</h3><p>Demleme kısaldıkça öğütme incelir: espresso pudra gibi, French press kaba tuz gibi.</p><a class="g-rules__more" href="${JOURNAL_URL}kahve-ogutme-rehberi/">Öğütme rehberi →</a></li>
        <li><span class="serif outline">04</span><h3 class="serif">Tazelik</h3><p>Çekirdeği demlemeden hemen önce öğüt, hava almayan kapta, güneşten uzak sakla.</p><a class="g-rules__more" href="${JOURNAL_URL}kahve-nasil-saklanir/">Kahve nasıl saklanır →</a></li>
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
  </section>

  <nav class="wrap g-related g-journal-teaser" aria-labelledby="gunluk-h">
    <h2 id="gunluk-h" class="cap cap--accent"><a href="${JOURNAL_URL}">Kahve Günlüğü'nden</a></h2>
    <ul class="g-related__list" role="list">${articles.slice(0, 4).map((a) => `<li><a href="${articleUrl(a)}"><span class="serif">${esc(a.title)}</span><span class="cap">Günlük</span></a></li>`).join('')}</ul>
  </nav>`;
}

/* ------------------------------------------------------------------ Tarif */
/** Aynı ekipmanla yapılan tarifler önce, kalan yer başka ekipmanlardan (iç bağlantı ağı için). */
export function relatedRecipes(r: Recipe, n = 4): Recipe[] {
  const same = recipes.filter((x) => x.equipment === r.equipment && x.id !== r.id);
  const idx = recipes.indexOf(r);
  const after = [...recipes.slice(idx + 1), ...recipes.slice(0, idx)];
  const others = after.filter((x) => x.equipment !== r.equipment);
  return [...same, ...others].slice(0, n);
}

/** "Kısaca": tarifin özü, ölçülerin hemen altında (yalnızca ek içeriği olan tariflerde). */
function introView(r: Recipe): string {
  const n = recipeNotes[r.id];
  if (!n) return '';
  return `
    <section class="wrap g-intro" aria-labelledby="kisaca-h">
      <h2 id="kisaca-h" class="cap cap--accent">Kısaca</h2>
      <p class="g-intro__text">${esc(n.intro)}</p>
    </section>`;
}

/** Sık yapılan hatalar: belirti → neden ve çözüm. */
function mistakesView(r: Recipe): string {
  const n = recipeNotes[r.id];
  if (!n?.mistakes.length) return '';
  return `
    <section class="wrap g-mistakes" aria-labelledby="hata-h">
      <h2 id="hata-h" class="serif g-h2">Sık yapılan <em>hatalar</em></h2>
      <dl class="g-mistakes__list">${n.mistakes.map((m) => `
        <div class="g-mistake"><dt class="serif">${esc(m.problem)}</dt><dd>${esc(m.fix)}</dd></div>`).join('')}
      </dl>
    </section>`;
}

const recipeLinked = (a: (typeof articles)[number], r: Recipe) =>
  a.recipeIds.includes(r.id) || a.blocks.some((b) => 'p' in b && b.p.includes(recipeUrl(r)));

/** Bu tarifle ilgili içecek tanımları (kahve çeşitleri) ve Günlük yazıları. */
function moreView(r: Recipe): string {
  const ds = drinksForRecipe(r.id);
  const posts = articles.filter((a) => recipeLinked(a, r)).slice(0, 3);
  if (!ds.length && !posts.length) return '';
  return `
    <nav class="wrap g-related" aria-labelledby="daha-h">
      <h2 id="daha-h" class="cap cap--accent">Daha fazlası</h2>
      <ul class="g-related__list" role="list">${ds.map((d) => `<li><a href="${VARIETIES_URL}#${d.id}"><span class="serif">${esc(d.name)} nedir?</span><span class="cap">Tadı ve kafeini</span></a></li>`).join('')}${posts.map((a) => `<li><a href="${articleUrl(a)}"><span class="serif">${esc(a.title)}</span><span class="cap">Kahve Günlüğü</span></a></li>`).join('')}</ul>
    </nav>`;
}

function relatedView(r: Recipe): string {
  const list = relatedRecipes(r);
  if (!list.length) return '';
  return `<section class="wrap g-related" aria-labelledby="benzer-h">
      <h2 id="benzer-h" class="cap cap--accent">Benzer tarifler</h2>
      <ul class="g-related__list" role="list">${list.map((x) => `<li><a href="${recipeUrl(x)}"><span class="serif">${esc(x.name)}</span><small>${esc(equipmentLabels[x.equipment])} · ${esc(recipeLongWait(x) ?? `${x.totalMinutes} dk`)}</small></a></li>`).join('')}</ul>
    </section>`;
}

function amountsRow(r: Recipe, servings: number): string {
  const a = scaleAmounts(r, servings);
  const cell = (label: string, value: string, unit = '') => `<div><dt>${label}</dt><dd class="serif">${value}<small>${unit}</small></dd></div>`;
  return [
    cell('Kahve', formatNum(a.coffeeG), ' g'),
    a.shotG !== undefined ? cell('Shot', formatNum(a.shotG), ' g') : '',
    a.brewWaterMl !== undefined ? cell('Su', String(a.brewWaterMl), ' ml') : '',
    a.topUpMl !== undefined ? cell('Üstüne su', String(a.topUpMl), ' ml') : '',
    a.milkMl !== undefined ? cell('Süt', String(a.milkMl), ' ml') : '',
    cell('Su ısısı', String(r.waterTempC), r.waterTempC <= 25 ? '°C · ' + esc(tempLabel(r.waterTempC).split('· ')[1] ?? '') : '°C'),
  ].join('');
}

export function recipeView(r: Recipe, servings = 1): string {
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
        <p class="serif g-step__title">${highlightLast(title)}</p>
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
        <a class="g-back" href="/rehber/#ekipman/${r.equipment}">← ${esc(equipmentLabels[r.equipment])} tarifleri</a>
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
      <dl class="g-amounts">${amountsRow(r, servings)}</dl>
      ${showsGrind(r) ? `<p class="g-grindline"><span class="cap">Öğütme</span> ${esc(grindLabels[r.grind])}</p>` : ''}
    </section>
${introView(r)}
${videoView(recipeVideo(r.id), hero(r))}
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

    ${mistakesView(r)}
    ${relatedView(r)}
    ${moreView(r)}

    <nav class="wrap g-pn" aria-label="Diğer tarifler">
      <a href="${recipeUrl(prev)}" class="g-pn__item"><span class="cap">← Önceki</span><span class="serif">${esc(prev.name)}</span></a>
      <a href="${recipeUrl(next)}" class="g-pn__item g-pn__item--next"><span class="cap">Sonraki →</span><span class="serif">${esc(next.name)}</span></a>
    </nav>
  </article>`;
}

