// Ana sayfa: "Bugün ne içsem?" — altı kısa soru, hepsi tek dokunuş (seçince kendiliğinden geçer).
// Mutfak soruları (ekipman, kahve, ekstra) uygulamayla ortak: src/features/suggest/kitchenQuiz.ts.
import { drinks, recipes } from '../src/content';
import { recipePhotos } from '../src/content/photos';
import { imageFor, type ImageKey } from '../src/content/images';
import type { Equipment, MilkPref, Mood, Recipe, TimePref } from '../src/content/types';
import { recommend } from '../src/engine';
import {
  COFFEE_OPTIONS, EXTRA_OPTIONS, GEAR_OPTIONS, gearList, pantryFrom, type CoffeeHave, type ExtraHave, type TileOption,
} from '../src/features/suggest/kitchenQuiz';
import { lineIconSvg } from '../src/components/lineIcons';

const KEY = 'coffem.web.answers';
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

type Photo<T> = { value: T; label: string; hint: string; art: ImageKey };
const GEAR_ART: Record<string, ImageKey> = {
  none: 'equipment:none', cezve: 'equipment:cezve', frenchpress: 'equipment:frenchpress', moka: 'equipment:moka', v60: 'equipment:v60', espresso: 'equipment:espresso',
};
const MOODS: Photo<Mood>[] = [
  { value: 'wake', label: 'Uyanmam lazım', hint: 'Gözlerim açılsın', art: 'mood:wake' },
  { value: 'enjoy', label: 'Keyif', hint: 'Yudum yudum', art: 'mood:enjoy' },
  { value: 'light', label: 'Hafif bir şey', hint: 'Yormasın', art: 'mood:light' },
  { value: 'sweet', label: 'Tatlı bir şey', hint: 'Canım tatlı çekti', art: 'mood:sweet' },
];
const MILK: Photo<MilkPref>[] = [
  { value: 'yes', label: 'Sütlü', hint: 'Yumuşak, kremsi', art: 'milk:yes' },
  { value: 'no', label: 'Sade', hint: 'Saf kahve', art: 'milk:no' },
  { value: 'any', label: 'Fark etmez', hint: 'Sürpriz yap', art: 'milk:any' },
];
const TIME: { value: TimePref; big: string; label: string }[] = [
  { value: 2, big: '2', label: 'dakika · kapıdayım' },
  { value: 5, big: '5', label: 'dakika · bir nefes' },
  { value: 'relaxed', big: '∞', label: 'acelem yok · ritüel' },
];

interface Answers { gear?: Equipment; coffee?: CoffeeHave; mood?: Mood; milk?: MilkPref; extra?: ExtraHave; time?: TimePref }
type StepKey = keyof Answers;
const STEPS: { key: StepKey; topic: string }[] = [
  { key: 'gear', topic: 'Ekipman' }, { key: 'coffee', topic: 'Kahve' }, { key: 'mood', topic: 'Ruh hali' },
  { key: 'milk', topic: 'Süt' }, { key: 'extra', topic: 'Dolap' }, { key: 'time', topic: 'Vakit' },
];

const heroOf = (r: Recipe | undefined, drinkId: string) =>
  (r && recipePhotos(r.id).hero) ?? imageFor(`drink:${drinkId}` as ImageKey)
  ?? drinks.find((d) => d.id === drinkId)?.recipeIds.map((id) => recipePhotos(id).hero).find(Boolean) ?? '/photos/misc/map-cup.webp';
const recipeUrl = (r: Recipe) => `/rehber/tarif/${r.id}/`;

function loadLast(): Answers {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; }
}

export function mountSuggest(root: HTMLElement) {
  const last = loadLast(); // önceki cevaplar yalnızca işaretli görünür; yine de her soru sorulur
  let step = 0;
  let a: Answers = {};
  let result: ReturnType<typeof recommend> | undefined;
  let shift = 0;
  let busy = false;

  const was = (k: StepKey, v: unknown) => (a[k] ?? last[k]) === v;

  const photoCard = <T,>(k: StepKey, o: Photo<T>) => `
    <button type="button" class="sg-opt" aria-pressed="${a[k] === o.value}" data-k="${k}" data-v="${String(o.value)}">
      <img src="${imageFor(o.art) ?? ''}" alt="" loading="lazy" decoding="async" />
      <span class="sg-opt__txt"><b>${esc(o.label)}</b><small>${esc(o.hint)}</small></span>
      ${was(k, o.value) && a[k] === undefined ? '<em class="sg-last">geçen sefer</em>' : ''}
      <i class="sg-opt__tick" aria-hidden="true">✓</i>
    </button>`;
  const tile = <T,>(k: StepKey, o: TileOption<T>, i: number) => `
    <button type="button" class="sg-tile" style="--i:${i}" aria-pressed="${a[k] === o.value}" data-k="${k}" data-v="${String(o.value)}">
      <span class="sg-tile__emoji" aria-hidden="true">${lineIconSvg(o.icon)}</span>
      <b>${esc(o.label)}</b><small>${esc(o.hint)}</small>
      ${was(k, o.value) && a[k] === undefined ? '<em class="sg-last">geçen sefer</em>' : ''}
    </button>`;

  const question = (title: string, lead: string, body: string) => {
    const n = step + 1;
    return `<div class="sg-q">
      <p class="sg-q__n"><span>${String(n).padStart(2, '0')}</span> / 0${STEPS.length} · ${STEPS[step].topic}</p>
      <h3 class="sg-q__title" tabindex="-1">${title}</h3>
      ${lead ? `<p class="sg-q__lead">${lead}</p>` : ''}
      ${body}
    </div>`;
  };

  function questionView(): string {
    switch (STEPS[step].key) {
      case 'gear': return question('Kahveyi neyle <em>yaparsın?</em>', 'En çok kullandığını seç. Hiçbir şeyin yoksa “Hiçbiri”: kupa ve kaşıkla yapılan bir sürü tarif var.',
        `<div class="sg-grid sg-grid--3">${GEAR_OPTIONS.map((o) => photoCard('gear', { value: o.value, label: o.label, hint: o.hint, art: GEAR_ART[o.value] })).join('')}</div>`);
      case 'coffee': return question('Evde hangi kahve <em>var?</em>', 'Bilmiyorsan paketin üstüne bak: “granül” yazıyorsa hazır kahvedir.',
        `<div class="sg-tiles sg-tiles--4">${COFFEE_OPTIONS.map((o, i) => tile('coffee', o, i)).join('')}</div>`);
      case 'mood': return question('Bugün neye ihtiyacın <em>var?</em>', '',
        `<div class="sg-grid sg-grid--4">${MOODS.map((o) => photoCard('mood', o)).join('')}</div>`);
      case 'milk': return question('Sütlü mü <em>olsun?</em>', '',
        `<div class="sg-grid sg-grid--3">${MILK.map((o) => photoCard('milk', o)).join('')}</div>`);
      case 'extra': return question('Dolapta bunlardan biri <em>var mı?</em>', 'Varsa daha eğlenceli şeyler önerebiliriz. Süt, şeker ve buz zaten var sayıyoruz.',
        `<div class="sg-tiles sg-tiles--6">${EXTRA_OPTIONS.map((o, i) => tile('extra', o, i)).join('')}</div>`);
      default: return question('Ne kadar vaktin <em>var?</em>', '',
        `<div class="sg-times">${TIME.map((o, i) => `<button type="button" class="sg-time" style="--i:${i}" aria-pressed="${a.time === o.value}" data-k="time" data-v="${String(o.value)}"><b>${o.big}</b><span>${o.label}</span></button>`).join('')}</div>`);
    }
  }

  function resultView(): string {
    if (!result) {
      return `<div class="sg-empty"><h3 class="sg-q__title" tabindex="-1">Bu seçimlerle <em>bir şey çıkmadı.</em></h3>
        <p class="sg-q__lead">Sütü “fark etmez” yap ya da evdeki kahveyi değiştir; bir sürü tarif açılır.</p>
        <button type="button" class="btn btn--cherry" data-restart>Baştan seç <span class="btn__orb">${ARROW}</span></button></div>`;
    }
    const all = [result.main, ...result.alternatives];
    const main = all[shift % all.length];
    const alts = all.filter((x) => x !== main);
    const r = main.recipe;
    const cta = r
      ? `<a class="btn btn--cherry" href="${recipeUrl(r)}">Tarife git, adım adım demle <span class="btn__orb">${ARROW}</span></a>`
      : `<p class="sg-res__outside">Bunu kafeden alabilirsin.</p>`;
    return `<div class="sg-res">
      <figure class="sg-res__photo"><img src="${heroOf(r, main.drink.id)}" alt="${esc(main.drink.name)}" decoding="async" /></figure>
      <div class="sg-res__body">
        <p class="sg-res__kicker">[ Bugün senin için ]</p>
        <h3 class="sg-res__name" tabindex="-1">${esc(r?.name ?? main.drink.name)}</h3>
        <p class="sg-res__desc">${esc(r?.summary ?? main.drink.description)}</p>
        ${r ? `<p class="sg-res__meta"><span>${r.totalMinutes >= 60 ? 'Bir gece' : `${r.totalMinutes} dk`}</span><span>${r.difficulty === 1 ? 'Kolay' : r.difficulty === 2 ? 'Orta' : 'Usta işi'}</span><span>${main.drink.caffeineMg} mg kafein</span></p>` : ''}
        <ul class="sg-res__why">${main.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="sg-res__ctas">${cta}
          ${all.length > 1 ? `<button type="button" class="btn btn--line btn--sm" data-another>Başka öner</button>` : ''}
          <button type="button" class="sg-link" data-kitchen>Mutfağını değiştir</button>
          <button type="button" class="sg-link" data-restart>Baştan seç</button>
        </div>
        ${alts.length ? `<p class="sg-res__alt-h">Bunlar da olur</p><ul class="sg-res__alts">${alts.map((x) => `<li><a href="${x.recipe ? recipeUrl(x.recipe) : '/rehber/'}">
          <img src="${heroOf(x.recipe, x.drink.id)}" alt="" loading="lazy" /><span><b>${esc(x.recipe?.name ?? x.drink.name)}</b><small>${x.recipe ? `${x.recipe.totalMinutes} dk` : 'Kafeden'}</small></span></a></li>`).join('')}</ul>` : ''}
        ${result.hint ? `<p class="sg-res__hint">${esc(result.hint)}</p>` : ''}
      </div>
    </div>`;
  }

  function render(focus: boolean) {
    const done = result !== undefined;
    root.innerHTML = `
      <div class="sg-top">
        ${!done && step > 0 ? '<button type="button" class="sg-back" data-back aria-label="Önceki soru">←</button>' : '<span class="sg-back sg-back--ghost" aria-hidden="true"></span>'}
        <div class="sg-prog" aria-hidden="true">${STEPS.map((_, i) => `<i${done || i <= step ? ' class="on"' : ''}></i>`).join('')}</div>
      </div>
      <div class="sg-stage">${done ? resultView() : questionView()}</div>`;
    if (focus) root.querySelector<HTMLElement>('.sg-q__title, .sg-res__name')?.focus({ preventScroll: true });
  }

  const finish = () => {
    const g = a.gear ?? 'none';
    result = recommend(
      { mood: a.mood!, milk: a.milk!, time: a.time!, equipment: gearList(g), pantry: pantryFrom(a.coffee ?? 'yok', a.extra ?? 'yok') },
      { drinks, recipes, entries: [], now: new Date() },
    );
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* gizli mod */ }
    shift = 0;
    render(true);
    const top = root.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight * 0.4) root.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' });
  };

  root.addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('button');
    if (!t || busy) return;
    const { k, v } = t.dataset;
    if (k && v !== undefined) {
      const key = k as StepKey;
      const val = key === 'time' ? (v === 'relaxed' ? 'relaxed' : Number(v)) : v;
      a = { ...a, [key]: val };
      // Seçimi hemen işaretle, kısa bir an sonra kendiliğinden sonraki soruya geç.
      root.querySelectorAll<HTMLElement>(`[data-k="${key}"]`).forEach((b) => b.setAttribute('aria-pressed', String(b === t)));
      busy = true;
      window.setTimeout(() => {
        busy = false;
        if (step >= STEPS.length - 1) finish();
        else { step++; render(true); }
      }, reduce() ? 120 : 320);
    } else if (t.dataset.back !== undefined) { step = Math.max(0, step - 1); render(true); }
    else if (t.dataset.another !== undefined) { shift++; render(true); }
    else if (t.dataset.kitchen !== undefined) { result = undefined; step = 0; render(true); }
    else if (t.dataset.restart !== undefined) { result = undefined; a = {}; step = 0; render(true); }
  });

  render(false);
}
