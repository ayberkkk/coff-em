// Ana sayfa: "Bugün ne içsem?" — önce mutfağını sorar (bir kez, bu tarayıcıda saklanır),
// sonra uygulamadaki gibi soru soru ilerler ve aynı öneri motoruyla sonucu gösterir.
import { drinks, recipes } from '../src/content';
import { PANTRY_GROUPS, isPantryItem, type PantryItem } from '../src/content/pantry';
import { recipePhotos } from '../src/content/photos';
import { imageFor, type ImageKey } from '../src/content/images';
import type { Equipment, MilkPref, Mood, Recipe, TimePref } from '../src/content/types';
import { recommend, type Suggestion } from '../src/engine';
import { makeableRecipes } from '../src/features/kitchen/kitchen';

const KEY = 'coffem.web.kitchen';
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

type Opt<T> = { value: T; label: string; hint: string; art: ImageKey };
const EQUIPMENT: Opt<Equipment>[] = [
  { value: 'none', label: 'Hiçbiri', hint: 'Kupa, kaşık, ocak yeter', art: 'equipment:none' },
  { value: 'cezve', label: 'Cezve', hint: 'Türk kahvesi', art: 'equipment:cezve' },
  { value: 'frenchpress', label: 'French press', hint: 'Bas, bekle, iç', art: 'equipment:frenchpress' },
  { value: 'moka', label: 'Moka pot', hint: 'Ocakta yoğun kahve', art: 'equipment:moka' },
  { value: 'v60', label: 'V60', hint: 'Damla damla filtre', art: 'equipment:v60' },
  { value: 'aeropress', label: 'AeroPress', hint: 'Bas, çevir, iç', art: 'equipment:aeropress' },
  { value: 'espresso', label: 'Espresso makinesi', hint: 'Evde kafe', art: 'equipment:espresso' },
];
const MOODS: Opt<Mood>[] = [
  { value: 'wake', label: 'Uyanmam lazım', hint: 'Gözlerim açılsın', art: 'mood:wake' },
  { value: 'enjoy', label: 'Keyif', hint: 'Yudum yudum', art: 'mood:enjoy' },
  { value: 'light', label: 'Hafif bir şey', hint: 'Yormasın', art: 'mood:light' },
  { value: 'sweet', label: 'Tatlı bir şey', hint: 'Canım tatlı çekti', art: 'mood:sweet' },
];
const MILK: Opt<MilkPref>[] = [
  { value: 'yes', label: 'Sütlü', hint: 'Yumuşak, kremsi', art: 'milk:yes' },
  { value: 'no', label: 'Sade', hint: 'Saf kahve', art: 'milk:no' },
  { value: 'any', label: 'Fark etmez', hint: 'Sürpriz yap', art: 'milk:any' },
];
const TIME: Opt<TimePref>[] = [
  { value: 2, label: '2 dakika', hint: 'Kapıdayım', art: 'time:quick' },
  { value: 5, label: '5 dakika', hint: 'Bir nefeslik mola', art: 'time:medium' },
  { value: 'relaxed', label: 'Acelem yok', hint: 'Ritüel zamanı', art: 'time:relaxed' },
];

interface Kitchen { equipment: Equipment[]; pantry: PantryItem[] }
interface State extends Kitchen { step: number; mood?: Mood; milk?: MilkPref; time?: TimePref }

function loadKitchen(): Kitchen | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!v || !Array.isArray(v.equipment) || !Array.isArray(v.pantry)) return null;
    const equipment = v.equipment.filter((e: unknown) => EQUIPMENT.some((o) => o.value === e)) as Equipment[];
    return { equipment: equipment.length ? equipment : ['none'], pantry: v.pantry.filter(isPantryItem) };
  } catch { return null; }
}
const saveKitchen = (k: Kitchen) => { try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* gizli mod */ } };

const STEPS = ['Ekipman', 'Dolap', 'Ruh hali', 'Süt', 'Vakit'];
const heroOf = (r: Recipe | undefined, drinkId: string) =>
  (r && recipePhotos(r.id).hero) ?? imageFor(`drink:${drinkId}` as ImageKey)
  ?? drinks.find((d) => d.id === drinkId)?.recipeIds.map((id) => recipePhotos(id).hero).find(Boolean) ?? '/photos/misc/map-cup.webp';
const recipeUrl = (r: Recipe) => `/rehber/#tarif/${r.id}`;

export function mountSuggest(root: HTMLElement) {
  const saved = loadKitchen();
  const s: State = saved ? { ...saved, step: 2 } : { equipment: [], pantry: ['sut', 'seker'], step: 0 };
  let result: { main: Suggestion; alternatives: Suggestion[]; hint?: string } | null | undefined;
  let shift = 0;

  const makeable = () => makeableRecipes(recipes, s.equipment.length ? s.equipment : ['none'], s.pantry);

  const card = <T,>(o: Opt<T>, on: boolean, attr: string) => `
    <button type="button" class="sg-opt" aria-pressed="${on}" ${attr}="${String(o.value)}">
      <img src="${imageFor(o.art) ?? ''}" alt="" loading="lazy" decoding="async" />
      <span class="sg-opt__txt"><b>${esc(o.label)}</b><small>${esc(o.hint)}</small></span>
      <i class="sg-opt__tick" aria-hidden="true">✓</i>
    </button>`;

  const question = (n: number, title: string, lead: string, body: string) => `
    <div class="sg-q">
      <p class="sg-q__n"><span>${String(n).padStart(2, '0')}</span> / 0${STEPS.length} · ${STEPS[n - 1]}</p>
      <h3 class="sg-q__title">${title}</h3>
      ${lead ? `<p class="sg-q__lead">${lead}</p>` : ''}
      ${body}
    </div>`;

  function kitchenLine() {
    const eq = s.equipment.includes('none') || !s.equipment.length ? 'ekipmansız' : s.equipment.map((e) => EQUIPMENT.find((o) => o.value === e)!.label).join(', ');
    return `<p class="sg-kitchen">Mutfağın: <b>${esc(eq)}</b> · ${s.pantry.length} malzeme · <b>${makeable().length}</b> tarif <button type="button" data-edit>Düzenle</button></p>`;
  }

  function body(): string {
    if (result !== undefined) return resultView();
    switch (s.step) {
      case 0: return question(1, 'Kahveyi neyle <em>yaparsın?</em>', 'Hiçbir şeyin yoksa “Hiçbiri”: kupa ve kaşıkla yapılan bir sürü tarif var.',
        `<div class="sg-grid sg-grid--eq">${EQUIPMENT.map((o) => card(o, s.equipment.includes(o.value), 'data-eq')).join('')}</div>`);
      case 1: return question(2, 'Evde neler <em>var?</em>', 'Aklına gelenlere dokun; yalnızca gerçekten yapabileceklerini önereceğiz.',
        PANTRY_GROUPS.map((g) => `<fieldset class="sg-group"><legend>${esc(g.title)}</legend><div class="sg-chips">${g.items.map((it) =>
          `<button type="button" class="sg-chip" aria-pressed="${s.pantry.includes(it.value)}" data-pantry="${it.value}"><span aria-hidden="true">${it.emoji}</span>${esc(it.label)}${it.hint ? `<small>${esc(it.hint)}</small>` : ''}</button>`).join('')}</div></fieldset>`).join(''));
      case 2: return kitchenLine() + question(3, 'Bugün neye ihtiyacın <em>var?</em>', '', `<div class="sg-grid sg-grid--4">${MOODS.map((o) => card(o, s.mood === o.value, 'data-mood')).join('')}</div>`);
      case 3: return question(4, 'Sütlü mü <em>olsun?</em>', '', `<div class="sg-grid sg-grid--3">${MILK.map((o) => card(o, s.milk === o.value, 'data-milk')).join('')}</div>`);
      default: return question(5, 'Ne kadar vaktin <em>var?</em>', '', `<div class="sg-grid sg-grid--3">${TIME.map((o) => card(o, s.time === o.value, 'data-time')).join('')}</div>`);
    }
  }

  function resultView(): string {
    if (!result) {
      return `<div class="sg-empty"><h3 class="sg-q__title">Bu seçimlerle <em>bir şey çıkmadı.</em></h3>
        <p class="sg-q__lead">Sütü “fark etmez” yap ya da mutfağına bir paket hazır kahve ekle; bir sürü tarif açılır.</p>
        <button type="button" class="btn btn--cherry" data-restart>Baştan seç ${ARROW}</button></div>`;
    }
    const all = [result.main, ...result.alternatives];
    const main = all[shift % all.length];
    const alts = all.filter((x) => x !== main);
    const r = main.recipe;
    const cta = r
      ? `<a class="btn btn--cherry" href="${recipeUrl(r)}">Tarife git, adım adım demle <span class="btn__orb">${ARROW}</span></a>`
      : `<p class="sg-res__outside">Bunu kafeden alabilirsin ☕</p>`;
    return `<div class="sg-res">
      <figure class="sg-res__photo"><img src="${heroOf(r, main.drink.id)}" alt="${esc(main.drink.name)}" decoding="async" /></figure>
      <div class="sg-res__body">
        <p class="sg-res__kicker">[ Bugün senin için ]</p>
        <h3 class="sg-res__name">${esc(r?.name ?? main.drink.name)}</h3>
        <p class="sg-res__desc">${esc(r?.summary ?? main.drink.description)}</p>
        ${r ? `<p class="sg-res__meta"><span>${r.totalMinutes >= 60 ? 'Bir gece' : `${r.totalMinutes} dk`}</span><span>${r.difficulty === 1 ? 'Kolay' : r.difficulty === 2 ? 'Orta' : 'Usta işi'}</span><span>${main.drink.caffeineMg} mg kafein</span></p>` : ''}
        <ul class="sg-res__why">${main.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="sg-res__ctas">${cta}
          ${all.length > 1 ? `<button type="button" class="btn btn--line btn--sm" data-another>Başka öner</button>` : ''}
          <button type="button" class="sg-link" data-restart>Baştan seç</button>
        </div>
        ${alts.length ? `<p class="sg-res__alt-h">Bunlar da olur</p><ul class="sg-res__alts">${alts.map((a) => `<li><a href="${a.recipe ? recipeUrl(a.recipe) : '/rehber/'}">
          <img src="${heroOf(a.recipe, a.drink.id)}" alt="" loading="lazy" /><span><b>${esc(a.recipe?.name ?? a.drink.name)}</b><small>${a.recipe ? `${a.recipe.totalMinutes} dk` : 'Kafeden'}</small></span></a></li>`).join('')}</ul>` : ''}
        ${result.hint ? `<p class="sg-res__hint">${esc(result.hint)}</p>` : ''}
      </div>
    </div>`;
  }

  function bar(): string {
    if (result !== undefined) return '';
    const back = s.step > 0 ? `<button type="button" class="sg-back" data-back aria-label="Geri">←</button>` : '';
    if (s.step === 0) {
      const ok = s.equipment.length > 0;
      return `<div class="sg-bar">${back}<button type="button" class="btn btn--cherry" data-next ${ok ? '' : 'disabled'}>${ok ? 'Devam' : 'Birini seç (yoksa “Hiçbiri”)'} ${ok ? `<span class="btn__orb">${ARROW}</span>` : ''}</button></div>`;
    }
    if (s.step === 1) {
      return `<div class="sg-bar">${back}<button type="button" class="btn btn--cherry" data-save>Kaydet · ${makeable().length} tarif yapabilirsin <span class="btn__orb">${ARROW}</span></button></div>`;
    }
    return back ? `<div class="sg-bar">${back}</div>` : '';
  }

  const progress = () => `<div class="sg-prog" aria-hidden="true">${STEPS.map((_, i) => `<i${i <= (result !== undefined ? STEPS.length : s.step) ? ' class="on"' : ''}></i>`).join('')}</div>`;

  function render(focus = true) {
    root.innerHTML = `${progress()}<div class="sg-stage" data-k="${s.step}-${result === undefined ? 'q' : 'r'}">${body()}</div>${bar()}`;
    if (focus) root.querySelector<HTMLElement>('.sg-q__title, .sg-res__name')?.setAttribute('tabindex', '-1');
  }

  const finish = () => {
    const equipment = s.equipment.length ? s.equipment : (['none'] as Equipment[]);
    result = recommend({ mood: s.mood!, milk: s.milk!, time: s.time!, equipment, pantry: s.pantry }, { drinks, recipes, entries: [], now: new Date() });
    shift = 0;
    render();
    root.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  const advance = () => window.setTimeout(() => { if (s.step >= 4) finish(); else { s.step++; render(); } }, 240);

  root.addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('button');
    if (!t) return;
    const d = t.dataset;
    if (d.eq) {
      const v = d.eq as Equipment;
      if (v === 'none') s.equipment = ['none'];
      else {
        const cur = s.equipment.filter((x) => x !== 'none');
        s.equipment = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
      }
      render(false);
    } else if (d.pantry) {
      const v = d.pantry as PantryItem;
      s.pantry = s.pantry.includes(v) ? s.pantry.filter((x) => x !== v) : [...s.pantry, v];
      t.setAttribute('aria-pressed', String(s.pantry.includes(v)));
      const save = root.querySelector('[data-save]');
      if (save) save.innerHTML = `Kaydet · ${makeable().length} tarif yapabilirsin <span class="btn__orb">${ARROW}</span>`;
    } else if (d.next !== undefined) { s.step = 1; render(); }
    else if (d.save !== undefined) { saveKitchen({ equipment: s.equipment, pantry: s.pantry }); s.step = 2; render(); }
    else if (d.edit !== undefined) { s.step = 0; render(); }
    else if (d.back !== undefined) { s.step--; render(); }
    else if (d.mood) { s.mood = d.mood as Mood; render(false); advance(); }
    else if (d.milk) { s.milk = d.milk as MilkPref; render(false); advance(); }
    else if (d.time) { s.time = d.time === 'relaxed' ? 'relaxed' : (Number(d.time) as TimePref); render(false); advance(); }
    else if (d.another !== undefined) { shift++; render(); }
    else if (d.restart !== undefined) { result = undefined; s.mood = s.milk = s.time = undefined; s.step = 2; render(); }
  });

  render(false);
}
